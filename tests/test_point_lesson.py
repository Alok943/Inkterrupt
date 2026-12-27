import asyncio
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from starlette.datastructures import QueryParams

from apps.api import main
from apps.api.filtration import experiment_note, relates_to_experiment


@pytest.mark.parametrize("query", [
    "filterBoard=0&filterFocus=sand",
    "filterBoard=1&filterBoard=1&filterFocus=sand",
    "filterBoard=1",
    "filterBoard=1&filterFocus=sand&filterGuess=both",
    "filterBoard=1&filterFocus=sand&filterFocus=paper",
    "filterBoard=1&filterFocus=unknown",
])
def test_board_needs_exactly_one_object_and_no_quiz(query):
    with pytest.raises(ValueError):
        experiment_note(QueryParams(query), "open", "9")


def test_board_scope():
    params = QueryParams(filterBoard="1", filterFocus="salt")
    for topic, level in (("motion", "9"), ("open", "8"), ("open", None)):
        with pytest.raises(ValueError):
            experiment_note(params, topic, level)
    for text in ("Yeh kya hai?", "ये क्या है?", "Ye क्या hai", "Aur yeh?", "और ये?"):
        assert relates_to_experiment(text)
    assert not relates_to_experiment("What is a galaxy?")


def test_same_spoken_question_changes_referent_without_inventing_a_prediction():
    async def run():
        params = QueryParams(filterBoard="1", filterFocus="sand")
        signals, spoken, sent = asyncio.Queue(), asyncio.Queue(), asyncio.Queue()
        ws = SimpleNamespace(query_params=params, receive=signals.get, send_json=sent.put)
        calls = []
        cancelled = asyncio.Event()

        async def transcripts():
            while True:
                yield SimpleNamespace(event="transcript.final", text=await spoken.get())

        async def answer(client, text, send, **kwargs):
            calls.append((text, kwargs))
            if len(calls) == 1:
                await send("audio", "first")
                try:
                    await asyncio.Event().wait()
                except asyncio.CancelledError:
                    await send("text", "expired")
                    cancelled.set()
                    raise
            await send("complete", True)

        async def expect(kind):
            event = await sent.get()
            assert event["type"] == kind, event

        with patch.object(main, "answer", answer):
            task = asyncio.create_task(main.session(
                ws, None, transcripts(), step=None, level="9",
                activity_note=experiment_note(params, "open", "9")))
            await expect("ready")
            await spoken.put("Yeh kya hai?")
            await expect("question")
            await expect("audio")
            await signals.put({"type": "websocket.receive",
                               "text": '{"type":"filter.select","id":"salt"}'})
            await expect("stopped")
            await cancelled.wait()
            assert len(calls) == 1
            await spoken.put("Yeh kya hai?")
            await expect("question")
            await expect("complete")
            await signals.put({"type": "websocket.disconnect"})
            await task

        assert len(calls) == 2
        for (text, context), target in zip(calls, ["sand grain", "blue dots"]):
            assert text == "Yeh kya hai?"
            assert context["lesson_note"].startswith("Selected: " + target)
            assert "chose" not in context["lesson_note"]
            assert not context.get("history")

    asyncio.run(asyncio.wait_for(run(), 5))
