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

        async def reply(client, question, send):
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
