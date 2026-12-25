import asyncio
from unittest.mock import patch
from types import SimpleNamespace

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
