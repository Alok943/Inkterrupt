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
