"""Exercise the installed STT serializers and the local voice endpoint without network calls."""
import asyncio
import json
from contextlib import asynccontextmanager
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from sarvamai.speech_to_text_realtime_streaming.socket_client import (
    AsyncSpeechToTextRealtimeStreamingSocketClient,
)

from apps.api import main

HEADERS = {"origin": "http://127.0.0.1:8765"}
URL = "/ws?topic=open&level=9&filterBoard=1&filterFocus=sand&pushToTalk=1"


class Wire:
    def __init__(self, text):
        self.events = []
        self.responses = asyncio.Queue()
        self.text = text

    async def send(self, packet):
        event = json.loads(packet)["event"]
        self.events.append(event)
        if event == "speech_end":
            await self.responses.put(json.dumps(
                {"event": "transcript.final", "utterance_idx": 0, "text": self.text}
            ))

    async def __aiter__(self):
        while True:
            yield await self.responses.get()


@pytest.mark.parametrize("text", ["Yeh kya hai?", ""])
def test_release_only(monkeypatch, text):
    wire = Wire(text)
    requests = []

    @asynccontextmanager
    async def stream(**kwargs):
        assert kwargs["endpointing"] == "manual"
        assert "silence_duration_ms" not in kwargs
        yield AsyncSpeechToTextRealtimeStreamingSocketClient(websocket=wire)

    async def answer(client, question, send, **context):
        assert context["filtration"] is True
        requests.append(question)
        await send("text", "A sand grain.")
        await send("audio", "mock")
        await send("complete", True)

    monkeypatch.setattr(main, "key", lambda: "test")
    monkeypatch.setattr(main, "AsyncSarvamAI", lambda **kw: SimpleNamespace(
        speech_to_text_realtime_streaming=SimpleNamespace(connect=stream)))
    monkeypatch.setattr(main, "answer", answer)
    with TestClient(main.app) as browser, browser.websocket_connect(URL, headers=HEADERS) as ws:
        assert ws.receive_json()["type"] == "ready"
        ws.send_bytes(b"ignored")
        ws.send_text("speech_start")
        ws.send_bytes(bytes(1280))
        assert ws.receive_json()["type"] == "input.forwarded"
        assert not requests
        ws.send_text("speech_end")
        ws.send_bytes(b"ignored")
        if text:
            assert [ws.receive_json()["type"] for _ in range(4)] == ["question", "text", "audio", "complete"]
        else:
            assert ws.receive_json()["type"] == "input.empty"
    assert requests == ([text] if text else [])
    assert wire.events == ["speech_start", "audio_input", "speech_end"]


def test_late_final_after_point_change():
    async def run():
        incoming, messages, finals = asyncio.Queue(), asyncio.Queue(), asyncio.Queue()
        from starlette.datastructures import QueryParams
        from unittest.mock import AsyncMock, patch

        class Stt:
            send_realtime_speech_start = AsyncMock()
            send_realtime_speech_end = AsyncMock()
            send_realtime_audio_input = AsyncMock()

            async def __aiter__(self):
                while True:
                    yield await finals.get()

        ws = SimpleNamespace(receive=incoming.get, send_json=messages.put,
                             query_params=QueryParams(URL.split("?")[1]))
        with patch.object(main, "answer", new_callable=AsyncMock) as answer:
            task = asyncio.create_task(main.session(ws, None, Stt(), step=None,
                                      level="9", activity_note="sand", manual=True))
            assert (await messages.get())["type"] == "ready"
            for msg in ("speech_start", "speech_end", '{"type":"filter.select","id":"salt"}'):
                await incoming.put({"type": "websocket.receive", "text": msg})
            assert (await messages.get())["type"] == "stopped"
            await finals.put(SimpleNamespace(event="transcript.final", text="What is this?"))
            assert (await messages.get())["type"] == "input.discarded"
            await incoming.put({"type": "websocket.disconnect"})
            await task
            answer.assert_not_awaited()
    asyncio.run(asyncio.wait_for(run(), 3))


def test_manual_requires_shared_board():
    with TestClient(main.app) as browser:
        for url in ("/ws?topic=open&pushToTalk=1", URL+"&pushToTalk=1"):
            with browser.websocket_connect(url, headers=HEADERS) as ws:
                assert ws.receive()["code"] == 1008
