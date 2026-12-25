import asyncio
from unittest.mock import patch
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from apps.api import main

headers = {"origin": "http://127.0.0.1:8765"}


def test_probe_and_no_secret():
    with patch.object(main, "key", return_value="hidden"), TestClient(main.app) as browser:
        assert browser.get("/api/health").json() == {"keyPresent": True}
        with browser.websocket_connect("/ws?mode=probe", headers=headers) as ws:
            assert ws.receive_json() == {"type": "ready"}


def test_missing_key():
    with patch.object(main, "key", return_value=""), TestClient(main.app) as browser:
        with browser.websocket_connect("/ws", headers=headers) as ws:
            assert ws.receive()["code"] == 4401


def test_interrupt_drops_late_reply():
    async def scenario():
        incoming = asyncio.Queue()
        sent = []
        finished = asyncio.Event()

        async def emit(msg):
            sent.append(msg)
            if msg["type"] == "text":
                incoming.put_nowait({"type": "websocket.receive", "text": "interrupt"})

        async def reply(client, question, send, **context):
            try:
                await send("text", "first")
                await asyncio.Event().wait()
            except asyncio.CancelledError:
                await send("text", "stale")
                finished.set()
                incoming.put_nowait({"type": "websocket.disconnect"})

        async def speech():
            yield SimpleNamespace(event="transcript.final", text="why?")
            await asyncio.Event().wait()

        socket = SimpleNamespace(receive=incoming.get, send_json=emit)
        with patch.object(main, "answer", reply):
            await asyncio.wait_for(main.session(socket, None, speech()), 3)
        assert finished.is_set()
        assert [msg["type"] for msg in sent] == ["ready", "question", "text", "stopped"]
        assert sent[-1]["turn"] > sent[-2]["turn"]

    asyncio.run(scenario())

def test_selection_survives_interrupt_and_rejects_stale_events():
    import json

    async def scenario():
        incoming = asyncio.Queue()
        allow_transcript = asyncio.Event()
        events = []
        contexts = []

        def control(text):
            incoming.put_nowait({"type": "websocket.receive", "text": text})

        for revision, target in [(2, "graph.segment.1"), (1, "graph.segment.2"),
                                 (2, "graph.segment.9"), (True, "graph.segment.0"), (2, [])]:
            control(json.dumps({"type": "board.select", "board_revision": revision,
                                "selected_id": target}))
        control("malformed")
        control("interrupt")

        async def emit(message):
            events.append(message["type"])
            if message["turn"] == 2:
                allow_transcript.set()

        async def speech():
            await allow_transcript.wait()
            yield SimpleNamespace(event="transcript.final", text="why?")
            await asyncio.Event().wait()

        async def reply(client, question, send, **context):
            contexts.append(context)
            incoming.put_nowait({"type": "websocket.disconnect"})

        socket = SimpleNamespace(receive=incoming.get, send_json=emit)
        with patch.object(main, "answer", reply):
            await asyncio.wait_for(main.session(socket, None, speech(), "at-rest", 2, main.VOICES["mohit"]), 2)
        assert events == ["ready", "stopped"] + ["invalidSelection"] * 5 + ["stopped", "question"]
        assert contexts == [{"step": "at-rest", "selected": "graph.segment.1", "speaker": "mohit_hi_conversational"}]

    asyncio.run(scenario())


def test_motion_prompt():
    for segment, label in enumerate(("OA", "AB", "BC")):
        prompt = main.tutor_prompt("practice", f"graph.segment.{segment}")
        assert f"Selected segment: {label}." in prompt
        assert "A(20,60), B(40,60)" in prompt
        assert "OA and BC both have speed 3" in prompt
        assert "horizontal" in prompt


def test_invalid_board_socket():
    with TestClient(main.app) as browser:
        for query in ("step=unknown", "revision=-1", "revision=1.0", "voice=", "voice=arbitrary",
                      "voice=kalpit&voice=ritu", "voice=ishita_hi_edtech"):
            with browser.websocket_connect("/ws?" + query, headers=headers) as ws:
                assert ws.receive()["code"] == 1008


def test_spoken_phrase():
    assert main.spoken_phrase("Hint: AB समतल है। सवाल: speed कितनी है?") == "AB समतल है। speed कितनी है?"
    assert main.spoken_phrase("  प्रश्न: OA या BC?") == "OA या BC?"
    assert main.spoken_phrase("A question about AB") == "A question about AB"


def test_voice_directory_and_socket_routing():
    from contextlib import asynccontextmanager
    from unittest.mock import AsyncMock

    @asynccontextmanager
    async def connect(**options):
        yield "recognizer"

    client = SimpleNamespace(speech_to_text_realtime_streaming=SimpleNamespace(connect=connect))
    with (TestClient(main.app) as browser, patch.object(main, 'key', return_value='mock'),
          patch.object(main, 'AsyncSarvamAI', return_value=client),
          patch.object(main, 'session', new_callable=AsyncMock) as session):
        assert browser.get('/api/voices').json() == ['mohit', 'kalpit', 'ishita', 'ritu']
        for voice, speaker in main.VOICES.items():
            with browser.websocket_connect('/ws?voice=' + voice, headers=headers):
                pass
            assert session.await_args.args[-1] == speaker


class Talk:
    """Drive session() with scripted transcripts, controls and replies. No provider."""
    def __init__(self):
        self.incoming, self.speech, self.sent, self.asked = asyncio.Queue(), asyncio.Queue(), [], []
        self.now = 0
        self.changed = asyncio.Event()

    def final(self, text):
        self.speech.put_nowait(SimpleNamespace(event="transcript.final", text=text))

    def partial(self, text):
        self.speech.put_nowait(SimpleNamespace(event="transcript.partial", text=text))

    def control(self, text="interrupt"):
        self.incoming.put_nowait({"type": "websocket.receive", "text": text})

    def select(self, target, revision=1):
        import json
        self.control(json.dumps({"type": "board.select", "board_revision": revision, "selected_id": target}))

    async def seen(self, kind, count=1):
        while sum(msg["type"] == kind for msg in self.sent) < count:
            self.changed.clear()
            await self.changed.wait()

    async def replied(self, count):
        while len(self.asked) < count:
            self.changed.clear()
            await self.changed.wait()

    def run(self, script, reply=None):
        async def pending(question, send):
            await asyncio.Event().wait()

        async def answer(client, question, send, **context):
            self.asked.append((question, context["selected"]))
            self.changed.set()
            await (reply or pending)(question, send)

        async def send_json(msg):
            if msg["data"] == "in flight":
                self.sending.set()
                try:
                    await asyncio.Event().wait()
                except asyncio.CancelledError:
                    pass
            self.sent.append(msg)
            self.changed.set()

        async def transcripts():
            while True:
                yield await self.speech.get()

        async def scenario():
            socket = SimpleNamespace(receive=self.incoming.get, send_json=send_json)
            with patch.object(main, "answer", answer), patch.object(main, "perf_counter", lambda: self.now):
                task = asyncio.create_task(main.session(socket, None, transcripts()))
                try:
                    await asyncio.wait_for(script(self), 3)
                finally:
                    self.incoming.put_nowait({"type": "websocket.disconnect"})
                    await asyncio.wait_for(task, 3)

        asyncio.run(scenario())
        turns = [msg["turn"] for msg in self.sent]
        assert turns == sorted(turns)
        questions = [msg["turn"] for msg in self.sent if msg["type"] == "question"]
        assert len(questions) == len(set(questions))
        return [question for question, _ in self.asked]


@pytest.mark.parametrize("interrupted", [True, False])
def test_split_question_is_joined(interrupted):
    async def script(talk):
        talk.final("यहाँ distance क्यों")
        await talk.replied(1)
        if interrupted:
            talk.control()
            await talk.seen("stopped")
        talk.final("नहीं बढ़ रहा?")
        await talk.replied(2)

    talk = Talk()
    whole = "यहाँ distance क्यों नहीं बढ़ रहा?"
    assert talk.run(script) == ["यहाँ distance क्यों", whole]
    # The learner sees the same question the teacher answers.
    assert [msg["data"] for msg in talk.sent if msg["type"] == "question"][-1] == whole


def test_interruption_after_audio_starts_fresh():
    async def reply(question, send):
        await send("audio", "pcm")
        await asyncio.Event().wait()

    async def script(talk):
        talk.final("first question")
        await talk.seen("audio")
        talk.control()
        await talk.seen("stopped")
        talk.final("second question")
        await talk.replied(2)

    assert Talk().run(script, reply) == ["first question", "second question"]


def test_captions_alone_keep_question():
    async def reply(question, send):
        await send("text", "caption")
        await send("firstAudio", 1)
        await asyncio.Event().wait()

    async def script(talk):
        talk.final("one")
        await talk.seen("firstAudio")
        talk.control()
        await talk.seen("stopped")
        talk.final("two")
        await talk.replied(2)

    assert Talk().run(script, reply) == ["one", "one two"]


def test_board_change_clears_question():
    async def script(talk):
        talk.final("about the old segment")
        await talk.replied(1)
        talk.select("graph.segment.2")
        await talk.seen("stopped")
        talk.final("why?")
        await talk.replied(2)
        # A rejected selection changes nothing, so the question stays open.
        talk.select("graph.segment.0", revision=9)
        await talk.seen("invalidSelection")
        talk.final("here")
        await talk.replied(3)

    talk = Talk()
    talk.run(script)
    assert talk.asked == [("about the old segment", None), ("why?", "graph.segment.2"),
                          ("why? here", "graph.segment.2")]


def test_manual_cancel_discards_unanswered_question_immediately():
    async def script(talk):
        talk.final("never mind")
        await talk.replied(1)
        talk.control("cancel")
        await talk.seen("stopped")
        talk.final("new question")
        await talk.replied(2)

    assert Talk().run(script) == ["never mind", "new question"]


def test_repeated_interrupt_cancels_question():
    async def script(talk):
        talk.final("never mind")
        await talk.replied(1)
        talk.control()
        talk.control()
        await talk.seen("stopped", 2)
        talk.final("new question")
        await talk.replied(2)

    assert Talk().run(script) == ["never mind", "new question"]


@pytest.mark.parametrize("failure", ["error", "timeout"])
def test_failed_reply_clears_question(failure):
    timeout = asyncio.timeout

    async def reply(question, send):
        if failure == "error":
            raise RuntimeError("provider")
        await asyncio.Event().wait()

    async def script(talk):
        talk.final("failed")
        await talk.seen("error")
        talk.final("retry")
        await talk.replied(2)

    with patch.object(main.asyncio, "timeout", lambda _: timeout(0.02)):
        assert Talk().run(script, reply) == ["failed", "retry"]


@pytest.mark.parametrize("late", ["audio", "error"])
def test_stale_reply_cannot_clear_newer_question(late):
    finished = []

    async def reply(question, send):
        try:
            await asyncio.Event().wait()
        except asyncio.CancelledError:
            if question != "one":
                raise
            finished.append(late)
            if late == "error":
                raise RuntimeError("late failure")
            await send("audio", "stale")

    async def script(talk):
        talk.final("one")
        await talk.replied(1)
        talk.final("two")
        await talk.replied(2)
        await asyncio.sleep(0)
        assert finished == [late]
        talk.control()
        await talk.seen("stopped")
        talk.final("three")
        await talk.replied(3)

    talk = Talk()
    assert talk.run(script, reply) == ["one", "one two", "one two three"]
    assert not {"audio", "error"} & {msg["type"] for msg in talk.sent}


def test_audio_in_flight_cannot_clear_newer_question():
    """The socket may finish an old packet after the next final has arrived."""
    async def reply(question, send):
        if question == "one":
            await send("audio", "in flight")
            return
        await asyncio.Event().wait()

    async def script(talk):
        talk.final("one")
        await talk.sending.wait()
        talk.final("two")
        await talk.replied(2)
        talk.control()
        await talk.seen("stopped")
        talk.final("three")
        await talk.replied(3)

    talk = Talk()
    talk.sending = asyncio.Event()
    assert talk.run(script, reply) == ["one", "one two", "one two three"]
    assert [msg["turn"] for msg in talk.sent if msg["type"] == "audio"] == [1]


def test_held_question_expires():
    async def script(talk):
        talk.final("old")
        await talk.replied(1)
        talk.now = 5
        talk.final("unrelated")
        await talk.replied(2)
        # Continuing speech keeps it open beyond one window.
        talk.now = 8
        talk.partial("and")
        await talk.seen("partial")
        talk.now = 11
        talk.final("and more")
        await talk.replied(3)

    assert Talk().run(script) == ["old", "unrelated", "unrelated and more"]


def test_held_question_is_bounded():
    async def script(talk):
        for count, text in enumerate(("a" * 300, "b" * 300, "c", "d" * 600, "e"), 1):
            talk.final(text)
            await talk.replied(count)

    assert Talk().run(script) == ["a" * 300, "b" * 300, "b" * 300 + " c", "d" * 600, "e"]


def test_disconnect_forgets_question():
    async def script(talk):
        talk.final("before")
        await talk.replied(1)

    async def again(talk):
        talk.final("after")
        await talk.replied(1)

    assert Talk().run(script) == ["before"]
    assert Talk().run(again) == ["after"]
