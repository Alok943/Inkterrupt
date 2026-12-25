"""Exercise the server-side playback acknowledgement through a real session loop."""
import asyncio
from types import SimpleNamespace

import pytest

from apps.api import main
from apps.api.drawing import Drawing


@pytest.mark.parametrize("control,remember", [
    (None, False), ('{"type":"playback.done","turn":1}', True),
    ('{"type":"playback.done","turn":0}', False),
    ('{"type":"playback.done","turn":true}', False),
    ("interrupt", False), ("cancel", False)
])
def test_playback_memory(monkeypatch, control, remember):
    async def run():
        received = asyncio.Queue()
        speech = asyncio.Queue()
        sent = asyncio.Queue()
        contexts = []

        async def answer(client, question, send, **kwargs):
            contexts.append(kwargs.get("history", []))
            await send("text", "पहले 40 m.")
            await send("audio", "audio")
            await send("complete", True)

        async def transcripts():
            while True:
                yield SimpleNamespace(event="transcript.final", text=await speech.get())

        monkeypatch.setattr(main, "answer", answer)
        socket = SimpleNamespace(receive=received.get, send_json=sent.put)
        task = asyncio.create_task(main.session(socket, None, transcripts(), step=Drawing(40, 0, (40, 0))))
        for text in ("Why?", "What about later?"):
            speech.put_nowait(text)
            while (await sent.get())["type"] != "complete":
                pass
            if control and len(contexts) == 1:
                received.put_nowait({"type": "websocket.receive", "text": control})
                # Use a rejected selection as a barrier on the control channel.
                received.put_nowait({"type": "websocket.receive", "text": "{}"})
                while (await sent.get())["type"] != "invalidSelection":
                    pass
        received.put_nowait({"type": "websocket.disconnect"})
        await task
        assert contexts == [[], [
            {"role": "user", "content": "Why?"},
            {"role": "assistant", "content": "पहले 40 m."}
        ] if remember else []]

    async def bounded():
        await asyncio.wait_for(run(), 3)

    asyncio.run(bounded())
