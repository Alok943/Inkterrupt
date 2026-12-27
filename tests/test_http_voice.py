import asyncio
import base64
import json

import httpx
import pytest

from apps.api.http_voice import stream_reply


class Audio(httpx.AsyncByteStream):
    def __init__(self, chunks):
        self.chunks = chunks

    async def __aiter__(self):
        for chunk in self.chunks:
            yield chunk


async def run(parts, chunks, events, status=200):
    queue = asyncio.Queue()
    for part in [*parts, None]:
        await queue.put(part)

    async def send(kind, data):
        events.append((kind, data))

    async def mark(kind):
        events.append((kind, None))

    def respond(request):
        assert request.headers["api-subscription-key"] == "mock"
        assert json.loads(request.content)["speech_sample_rate"] == 24000
        return httpx.Response(status, headers={"content-type": "audio/pcm"}, stream=Audio(chunks))

    await stream_reply(queue, send, mark, "mock", "model", "voice",
                       transport=httpx.MockTransport(respond))


def test_http_audio_alignment_and_caption():
    events = []
    asyncio.run(run(["<happy>AB.", "[LAUGH]Why?"], [b"a", b"bc", b"def"], events))
    assert events[0] == ("text", "AB. Why?")
    frames = [base64.b64decode(data) for kind, data in events if kind == "audio"]
    assert frames == [b"ab", b"cdef"]
    assert events.count(("firstAudio", None)) == 1
    assert events[-1] == ("complete", True)


@pytest.mark.parametrize("parts,chunks", [([], []), (["x"*501], [b"aa"]),
                                           (["ok"], []), (["ok"], [b"abc"])])
def test_invalid_reply(parts, chunks):
    events = []
    with pytest.raises(ValueError):
        asyncio.run(run(parts, chunks, events))
    assert ("complete", True) not in events


def test_http_refusal():
    events = []
    with pytest.raises(httpx.HTTPStatusError):
        asyncio.run(run(["ok"], [], events, 403))
    assert ("firstAudio", None) not in events


def test_cancel_closes_stream_before_late_audio():
    async def scenario():
        started = asyncio.Event()
        closed = asyncio.Event()
        events = []

        class Waiting(httpx.AsyncByteStream):
            async def __aiter__(self):
                yield b"ab"
                started.set()
                await asyncio.Event().wait()
                yield b"cd"

            async def aclose(self):
                closed.set()

        async def send(kind, value):
            events.append(kind)

        async def mark(kind):
            events.append(kind)

        def respond(request):
            return httpx.Response(200, headers={"content-type": "audio/pcm"}, stream=Waiting())

        queue = asyncio.Queue()
        queue.put_nowait("ok")
        queue.put_nowait(None)
        task = asyncio.create_task(stream_reply(queue, send, mark, "key", "model", "voice",
                                               transport=httpx.MockTransport(respond)))
        await asyncio.wait_for(started.wait(), 2)
        task.cancel()
        with pytest.raises(asyncio.CancelledError):
            await task
        assert closed.is_set()
        assert events.count("audio") == 1
        assert "complete" not in events

    asyncio.run(scenario())


@pytest.mark.parametrize("fail_second", [False, True])
def test_pro_audio_before_generation_finishes(monkeypatch, fail_second):
    """The generator cannot finish until the first PCM packet reaches the socket."""
    from apps.api import main

    async def scenario():
        audible = asyncio.Event()
        events, requests = [], []

        async def tokens(client, messages):
            yield "[[title:Speed]]First sentence. "
            await audible.wait()
            yield "Then x < 5."

        async def send(kind, value):
            events.append((kind, value))
            if kind == "audio":
                audible.set()

        def respond(request):
            body = json.loads(request.content)
            assert body["model"] == "bulbul:v4-pro"
            requests.append(body["text"])
            if len(requests) == 2 and fail_second:
                return httpx.Response(503)
            return httpx.Response(200, headers={"content-type": "audio/pcm"}, stream=Audio([b"a", b"b"]))

        async def http(*args, **kwargs):
            await stream_reply(*args, **kwargs, transport=httpx.MockTransport(respond))

        monkeypatch.setenv("INKTERRUPT_HTTP_TTS_MODEL", "bulbul:v4-pro")
        monkeypatch.setattr(main, "key", lambda: "mock")
        monkeypatch.setattr(main, "tutor_tokens", tokens)
        monkeypatch.setattr(main, "stream_reply", http)
        try:
            await asyncio.wait_for(main.answer(None, "Explain speed", send, step=None, playground_focus=""), 3)
        except ExceptionGroup as exc:
            assert fail_second and isinstance(exc.exceptions[0], httpx.HTTPStatusError)
        assert requests == ["First sentence.", "Then x less than 5."]
        assert "".join(v for k, v in events if k == "text") == "First sentence. Then x < 5."
        kinds = [k for k, _ in events]
        assert kinds.count("playground.cue") == 1
        assert kinds.count("firstPhrase") == kinds.count("httpHeaders") == kinds.count("firstAudio") == 1
        assert kinds.count("audio") == (1 if fail_second else 2)
        assert kinds.count("complete") == (0 if fail_second else 1)
        if not fail_second:
            assert events[-1] == ("complete", True)

    asyncio.run(scenario())


@pytest.mark.parametrize("cancel", [False, True])
def test_prefetch_order_and_cleanup(monkeypatch, cancel):
    """The first response waits for the next request. Both must close on interruption."""
    from apps.api import main
    from apps.api.http_voice import speakable
    assert speakable("<confused>x < 3</confused>") == "x less than 3"

    async def scenario():
        events, requests, closed = [], [], []
        second = asyncio.Event()
        messages = []

        class Segment(httpx.AsyncByteStream):
            def __init__(self, name):
                self.name = name

            async def __aiter__(self):
                if self.name == "One.":
                    yield b"aa"
                    await second.wait()
                    if cancel:
                        await asyncio.Event().wait()
                    yield b"bb"
                else:
                    second.set()
                    yield b"cc"
                    if cancel:
                        await asyncio.Event().wait()

            async def aclose(self):
                closed.append(self.name)

        async def tokens(client, prompt):
            messages.extend(prompt)
            yield "[[title:Start]]One. [[step:Next]]Two."

        async def send(kind, data):
            events.append((kind, data))

        def respond(request):
            name = json.loads(request.content)["text"]
            requests.append(name)
            return httpx.Response(200, headers={"content-type": "audio/pcm"}, stream=Segment(name))

        async def http(*args, **kwargs):
            await stream_reply(*args, **kwargs, transport=httpx.MockTransport(respond))

        monkeypatch.setenv("INKTERRUPT_HTTP_TTS_MODEL", "bulbul:v4-pro")
        monkeypatch.setattr(main, "key", lambda: "mock")
        monkeypatch.setattr(main, "tutor_tokens", tokens)
        monkeypatch.setattr(main, "stream_reply", http)
        task = asyncio.create_task(main.answer(None, "ek example do", send, step=None,
                                               playground_focus='{"selected":"Cloud","kind":"note"}'))
        await asyncio.wait_for(second.wait(), 3)
        if cancel:
            task.cancel()
            with pytest.raises(asyncio.CancelledError):
                await task
            assert not any(k == "complete" for k, _ in events)
        else:
            await asyncio.wait_for(task, 3)
            assert [v["atSample"] for k, v in events if k == "playground.cue"] == [0, 2]
            assert [v for k, v in events if k == "speech.segment"] == [0, 2]
            assert b"".join(base64.b64decode(v) for k, v in events if k == "audio") == b"aabbcc"
            assert events[-1] == ("complete", True)
        assert "example of the board item" in messages[0]["content"]
        assert requests == ["One.", "Two."]
        assert sorted(closed) == ["One.", "Two."]

    asyncio.run(scenario())


def test_http_voice_language_code():
    async def scenario():
        seen = []

        def respond(request):
            seen.append(json.loads(request.content)["language_code"])
            return httpx.Response(200, headers={"content-type": "audio/pcm"}, content=b"\x01\x02")

        queue = asyncio.Queue()
        await queue.put("Hello world.")
        await queue.put(None)

        async def noop(*_):
            pass

        await stream_reply(queue, noop, noop, "key", "bulbul:v4-pro", "mohit_hi_conversational",
                           transport=httpx.MockTransport(respond), language="en-IN")
        assert seen == ["en-IN"]

    asyncio.run(scenario())


def test_first_sentence_starts_before_queued_followup():
    from apps.api.http_voice import _batches

    async def run():
        queue = asyncio.Queue()
        first = "The graph meets the horizontal axis twice."
        for part in (first, "Look closely.", "Now count.", None):
            queue.put_nowait(part)
        batches = [item async for item in _batches(queue)]
        assert batches == [(first, []), ("Look closely. Now count.", [])]
    asyncio.run(run())
