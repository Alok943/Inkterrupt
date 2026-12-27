"""Interrupt a reply through the real session loop and inspect the next model request. No provider."""
import asyncio
import base64
from contextlib import asynccontextmanager
import json
from types import SimpleNamespace

import pytest
from starlette.datastructures import QueryParams

from apps.api import main
from apps.api.filtration import experiment_note

REPLY = "Because sand particles are larger than the gaps in the filter paper so they stay on top of it. "
BOARD = QueryParams(filterBoard="1", filterFocus="sand")


def second(count):
    return base64.b64encode(bytes(48000 * count)).decode()


def ask_twice(monkeypatch, controls, follow_up, *, audio=6, finished=False):
    """Return the messages sent to the model for the follow-up."""
    monkeypatch.delenv("INKTERRUPT_HTTP_TTS_MODEL", raising=False)
    monkeypatch.delenv("INKTERRUPT_EXPRESSIVE_MODEL", raising=False)
    requests = []

    class Voice:
        def __init__(self):
            self.flushed = asyncio.Event()

        async def configure(self, **kwargs):
            pass

        async def convert(self, part):
            pass

        async def flush(self):
            self.flushed.set()

        async def __aiter__(self):
            await self.flushed.wait()
            if len(requests) > 1 or audio:
                yield SimpleNamespace(type="audio", data=SimpleNamespace(audio=second(audio or 1)))
            if len(requests) > 1 or finished:
                yield SimpleNamespace(type="event", data=SimpleNamespace(event_type="final"))
            await asyncio.Event().wait()

    @asynccontextmanager
    async def connect(**kwargs):
        yield Voice()

    async def model(**kwargs):
        requests.append(kwargs["messages"])

        async def tokens():
            yield SimpleNamespace(choices=[SimpleNamespace(delta=SimpleNamespace(content=REPLY))])
        return tokens()

    async def run():
        received, speech, sent = asyncio.Queue(), asyncio.Queue(), asyncio.Queue()

        async def transcripts():
            while True:
                yield SimpleNamespace(event="transcript.final", text=await speech.get())

        async def until(*kinds):
            wanted = set(kinds)
            while wanted:
                event = await sent.get()
                assert event["type"] != "error", event
                wanted.discard(event["type"])

        client = SimpleNamespace(chat=SimpleNamespace(completions_v2=model),
                                 text_to_speech_streaming=SimpleNamespace(connect=connect))
        ws = SimpleNamespace(receive=received.get, send_json=sent.put, query_params=BOARD)
        task = asyncio.create_task(main.session(ws, client, transcripts(), step=None, level="9",
                                                activity_note=experiment_note(BOARD, "open", "9")))
        await speech.put("Why does sand stay on the filter paper?")
        await until("text", *(["audio"] if audio else []), *(["complete"] if finished else []))
        for control in controls:
            await received.put({"type": "websocket.receive",
                                "text": control if isinstance(control, str) else json.dumps(control)})
        await until("stopped")
        await speech.put(follow_up)
        await until("complete")
        await received.put({"type": "websocket.disconnect"})
        await task

    asyncio.run(asyncio.wait_for(run(), 2))
    assert len(requests) == 2  # One model request per question.
    return requests[1]


def played(ms, turn=1):
    return {"type": "playback.heard", "turn": turn, "ms": ms}


@pytest.mark.parametrize("finished", [False, True])
def test_larger_than_what(monkeypatch, finished):
    system, question, partial, follow_up = ask_twice(
        monkeypatch, [played(3000), "cancel"], "Larger than what?", finished=finished)
    assert question["content"] == "Why does sand stay on the filter paper?"
    assert partial["role"] == "assistant" and partial["content"].startswith("Because sand particles are")
    assert "stay on top" not in str([system, partial])  # Generated but unplayed.
    assert "interrupted the last reply" in system["content"]
    assert follow_up == {"role": "user", "content": "Larger than what?"}


def test_stopped_before_any_audio_keeps_the_question_alone(monkeypatch):
    _, question, partial, follow_up = ask_twice(monkeypatch, ["cancel"], "What about salt?", audio=0)
    assert question["content"].startswith("Why does sand") and "Because" not in partial["content"]
    assert follow_up["content"] == "What about salt?"


def test_joined_question_is_not_repeated(monkeypatch):
    messages = ask_twice(monkeypatch, ["interrupt"], "and not salt?", audio=0)
    assert [m["content"] for m in messages[1:]] == ["Why does sand stay on the filter paper? and not salt?"]


@pytest.mark.parametrize("report", [
    played(3000, turn=0), played(3000, turn=2), played("3000"), played(True), played(2.5), played(None),
    {"type": "playback.heard"}, {"type": "playback.heard", "turn": True, "ms": 3000},
])
def test_bad_report_claims_nothing(monkeypatch, report):
    messages = ask_twice(monkeypatch, [report, "cancel"], "Larger than what?")
    assert "Because" not in str(messages)


def test_new_selection_forgets_the_old_object(monkeypatch):
    messages = ask_twice(monkeypatch, [played(3000), {"type": "filter.select", "id": "salt"}], "Yeh kya hai sir?")
    assert [m["role"] for m in messages] == ["system", "user"]
    assert "Selected: blue dots" in messages[0]["content"]


@pytest.mark.parametrize("question", [
    "yeh kya hai sir?", "यह क्या है सर?", "aur yeh kya hai", "और यह क्या है?", "explain this please",
    "iske baare mein batao", "इसके बारे में बताओ", "ये नीले बिंदु क्या हैं", "ये यहाँ क्यों रुक गया",
    "what happens over here", "पानी कहाँ जाता है", "ye paper kya karta hai", "What is this equation?",
    "What is a galaxy?",
])
def test_selected_object_is_available_on_every_board_turn(monkeypatch, question):
    prompt = ask_twice(monkeypatch, [{"type": "filter.select", "id": "salt"}], question)[0]["content"]
    assert "blue dots representing dissolved salt" in prompt and "Never suggest tasting" in prompt


@pytest.mark.parametrize("question", ["What is a galaxy?", "What is this equation?", "yeh equation kya hai", "Newton ka niyam"])
def test_other_topics_do_not_get_filtration_details(monkeypatch, question):
    prompt = ask_twice(monkeypatch, [{"type": "filter.select", "id": "salt"}], question)[0]["content"]
    assert "wider than the gaps" not in prompt and "do not mention the diagram" in prompt
