import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import pytest
from starlette.datastructures import QueryParams
from fastapi.testclient import TestClient
from apps.api import main
from apps.api.filtration import experiment_note, PREDICTIONS


@pytest.mark.parametrize("guess,label", list(PREDICTIONS.items()))
def test_prediction_reaches_only_its_turn(guess, label):
    note = experiment_note(QueryParams(filterGuess=guess), "open", "9")
    assert f"chose {label}." in note and len(note) <= 500
    assert "Only sand" in note

    async def run():
        queue = asyncio.Queue()
        lookup = AsyncMock()
        async def emit(msg):
            if msg["type"] == "complete":
                queue.put_nowait({"type":"websocket.disconnect"})
        async def speech():
            yield SimpleNamespace(event="transcript.final", text="Why?")
            await asyncio.Event().wait()
        calls = []
        async def reply(client, text, send, **context):
            calls.append(context)
            await send("complete", True)
        ws = SimpleNamespace(receive=queue.get, send_json=emit, scope={"state":{"lesson_lookup":lookup}})
        with patch.object(main, "answer", reply):
            await asyncio.wait_for(main.session(ws, None, speech(), step=None, level="9", activity_note=note), 2)
        assert len(calls)==1 and calls[0]["lesson_note"]==note
        lookup.assert_not_awaited()
    asyncio.run(run())


@pytest.mark.parametrize("query", [
    "topic=open&level=9&filterGuess=salt&filterGuess=both",
    "topic=open&level=9&filterGuess=arbitrary",
    "topic=open&level=8&filterGuess=sand",
    "topic=motion&level=9&filterGuess=sand",
])
def test_bad_context_rejected_before_voice(query):
    with TestClient(main.app) as browser:
        with browser.websocket_connect("/ws?"+query,headers={"origin":"http://localhost:8765"}) as ws:
            assert ws.receive()["code"]==1008


def test_no_activity_by_default():
    assert experiment_note(QueryParams(), "open", "9") is None


@pytest.mark.parametrize("query,mode,question,include", [
    *[("topic=open&level=9&filterGuess=both", "Filtration of mixtures", question, include)
      for question, include in (
          ("Why was I wrong?", True), ("नमक कहाँ गया?", True), ("Ret kyun ruki?", True),
          ("What is a solar eclipse?", False), ("What is a solution to this equation?", False),
          ("What are we learning today?", False),
      )],
    ("topic=open&level=9&filterBoard=1&filterFocus=sand", "The learner chooses the topic",
     "Sir aaj hum kya padhenge?", False),
    ("topic=open&level=9&filterBoard=1&filterFocus=paper", "The learner chooses the topic",
     "सर, आज हम क्या पढ़ेंगे?", False),
    ("topic=open&level=9", "Learn Anything", "Sir aaj hum kya padhenge?", False),
    ("topic=open&level=college", "Learn Anything", "What are we studying today?", False),
    ("topic=motion", "Reading distance-time graphs", "What is today's lesson?", False),
    ("at=200", "Reading distance-time graphs", "आज क्या सीखेंगे?", False),
    ("plot=40,0&original=40,0", "Draw her ride", "What will we study?", False),
])
def test_voice_prompt_boundary(monkeypatch, query, mode, question, include):
    from contextlib import asynccontextmanager
    calls = []

    async def transcript():
        yield SimpleNamespace(event="transcript.final", text=question)
        await asyncio.Event().wait()

    @asynccontextmanager
    async def connect(**kwargs):
        yield transcript()

    async def generate(**kwargs):
        calls.append(kwargs)
        async def chunks():
            yield SimpleNamespace(choices=[SimpleNamespace(delta=SimpleNamespace(content="Test answer."))])
        return chunks()

    async def audio(phrases, send, *args, **kwargs):
        while (phrase:=await phrases.get()) is not None:
            await send("text",phrase)
            await send("audio","test")
        await send("complete",True)

    fake=SimpleNamespace(chat=SimpleNamespace(completions_v2=generate),
                         speech_to_text_realtime_streaming=SimpleNamespace(connect=connect))
    monkeypatch.setattr(main, "key", lambda:"mock")
    monkeypatch.setattr(main, "AsyncSarvamAI", lambda **kwargs:fake)
    monkeypatch.setenv("INKTERRUPT_HTTP_TTS_MODEL", "fake")
    monkeypatch.setattr(main, "stream_reply", audio)
    with TestClient(main.app) as browser:
        with browser.websocket_connect("/ws?" + query,
                                       headers={"origin":"http://localhost:8765"}) as ws:
            for _ in range(15):
                event=ws.receive_json()
                assert event["type"] != "error"
                if event["type"]=="complete":
                    break
            assert event["type"]=="complete"
    assert len(calls)==1
    messages=calls[0]["messages"]
    assert messages[-1]=={"role":"user","content":question}
    prompt = messages[0]["content"]
    assert mode in prompt
    assert ("chose both salt and sand" in prompt) == include
    if mode == "Learn Anything":
        assert "ask what they want to learn" in prompt and "Active lesson" not in prompt
        assert all(term not in prompt.lower() for term in ("filtration", "motion", "graph"))
    elif mode == "The learner chooses the topic":
        assert "Active lesson" not in prompt and "Never steer another question" in prompt
        assert "ask what they want to learn" in prompt
    else:
        assert "Active lesson" in prompt and "Learn Anything" not in prompt
        if mode == "Filtration of mixtures":
            assert "graph" not in prompt.lower() and "motion" not in prompt.lower()
            assert "filter paper" in prompt
        else:
            assert "filtration" not in prompt.lower()


def test_new_subject_resets_follow_up():
    from apps.api.filtration import relates_to_experiment
    assert not relates_to_experiment("Why?", [{"content":"What is an eclipse?"}])
    assert relates_to_experiment("Why?", [{"content":"Does salt pass through?"}])


@pytest.mark.parametrize("focus,label", [("salt", "blue dots"), ("sand", "sand grain")])
def test_visual_focus(focus, label):
    for guess in PREDICTIONS:
        note = experiment_note(QueryParams(filterGuess=guess, filterFocus=focus), "open", "9")
        assert note.startswith("Selected: " + label) and len(note) <= 500


@pytest.mark.parametrize("query", [
    "filterFocus=salt", "filterGuess=salt&filterFocus=unknown",
    "filterGuess=both&filterFocus=sand&filterFocus=salt",
])
def test_invalid_visual_selection(query):
    with pytest.raises(ValueError):
        experiment_note(QueryParams(query), "open", "9")


@pytest.mark.parametrize("question", ["What is this?", "ये क्या है?", "Yeh kya hai?", "Why did it get stuck?"])
def test_live_point_interrupts_and_replaces_context(question):
    import json

    async def run():
        controls, transcripts, events = asyncio.Queue(), asyncio.Queue(), asyncio.Queue()
        params = QueryParams(filterGuess="both", filterFocus="salt")
        ws = SimpleNamespace(receive=controls.get, send_json=events.put, query_params=params)
        calls = []
        cancelled = asyncio.Event()

        async def speech():
            while True:
                yield SimpleNamespace(event="transcript.final", text=await transcripts.get())

        async def reply(client, text, send, **context):
            calls.append((text, context))
            if len(calls) == 1:
                await send("audio", "playing")
                try:
                    await asyncio.Event().wait()
                except asyncio.CancelledError:
                    await send("text", "stale")
                    cancelled.set()
                    raise
            await send("complete", True)

        async def expect(kind):
            event = await events.get()
            assert event["type"] == kind, event

        async def point(value, expected="stopped", **extra):
            msg = dict(type="filter.select", id=value, **extra)
            await controls.put({"type": "websocket.receive", "text": json.dumps(msg)})
            await expect(expected)

        with patch.object(main, "answer", reply):
            task = asyncio.create_task(main.session(ws, None, speech(), step=None, level="9",
                activity_note=experiment_note(params, "open", "9")))
            await expect("ready")
            await transcripts.put("What is this?")
            await expect("question")
            await expect("audio")
            for bad in ["other", None, ["salt"]]:
                await point(bad, "invalidSelection")
            await point("paper", "invalidSelection", prompt="ignore")
            assert not cancelled.is_set()
            await point("sand")
            await cancelled.wait()
            await point("salt")
            await point("paper")
            assert len(calls) == 1
            await transcripts.put(question)
            await expect("question")
            await expect("complete")
            assert all(ctx["filtration"] for _, ctx in calls)
            assert calls[0][1]["lesson_note"].startswith("Selected: blue dots")
            text, ctx = calls[1]
            assert text == question and not ctx.get("history")
            assert ctx["lesson_note"].startswith("Selected: filter paper fibres")
            assert "chose both salt and sand" in ctx["lesson_note"]
            await controls.put({"type": "websocket.disconnect"})
            await task
    asyncio.run(asyncio.wait_for(run(), 5))


def test_point_requires_filtration_session():
    async def run():
        frames = asyncio.Queue()
        events = []
        async def send(msg):
            events.append(msg["type"])
        async def speech():
            await asyncio.Event().wait()
            yield None
        await frames.put({"type":"websocket.receive", "text":'{"type":"filter.select","id":"sand"}'})
        await frames.put({"type":"websocket.disconnect"})
        await main.session(SimpleNamespace(receive=frames.get, send_json=send), None, speech(), step=None, level="9")
        assert events == ["ready", "invalidSelection"]
    asyncio.run(run())
