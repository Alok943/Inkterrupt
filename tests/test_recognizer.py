"""Provider streams close after 60 idle seconds. The lesson must carry on. No provider calls."""
import asyncio
from contextlib import asynccontextmanager
import json
from types import SimpleNamespace as N

from fastapi.testclient import TestClient
import pytest

from apps.api import main
from apps.api.tutor import tutor_prompt

URL = "/ws?topic=open&level=9&filterBoard=1&filterFocus=sand&pushToTalk=1"
HEADERS = {"origin": "http://localhost:8765"}


class Provider:
    """Each entry in plan is how one recognition stream behaves."""
    def __init__(self, *plan):
        self.plan, self.opened, self.asked, self.frames = list(plan), 0, [], []

    @asynccontextmanager
    async def connect(self, **kwargs):
        kind = self.plan[self.opened]
        self.opened += 1
        if kind == "refused":
            raise ConnectionError
        events, provider, number = asyncio.Queue(), self, self.opened

        class Stream:
            closed = False

            async def _check(self):
                if self.closed:
                    raise ConnectionError

            async def send_realtime_speech_start(self, _):
                await self._check()

            async def send_realtime_audio_input(self, _):
                await self._check()
                provider.frames.append(number)
                if kind == "dies while speaking":
                    self.closed = True
                    events.put_nowait(None)

            async def send_realtime_speech_end(self, _):
                await self._check()
                events.put_nowait(N(event="error", code="chunk_too_large", is_fatal=False))
                events.put_nowait(N(event="transcript.final", text=f"question {number}"))
                if kind == "idles out":
                    events.put_nowait(N(event="error", code="inactivity_timeout", is_fatal=True))

            async def __aiter__(self):
                while (event := await events.get()) is not None:
                    self.closed = getattr(event, "is_fatal", False)
                    yield event
        yield Stream()


def talk(monkeypatch, provider, rounds):
    histories = []

    async def answer(client, question, send, **context):
        histories.append((question, context.get("history", [])))
        await send("text", "reply to " + question)
        await send("audio", "AAAA")
        await send("complete", True)

    monkeypatch.setattr(main, "key", lambda: "test")
    monkeypatch.setattr(main, "answer", answer)
    monkeypatch.setattr(main, "AsyncSarvamAI", lambda **kw: N(
        speech_to_text_realtime_streaming=N(connect=provider.connect)))
    seen = []
    with TestClient(main.app) as browser, browser.websocket_connect(URL, headers=HEADERS) as ws:
        assert ws.receive_json()["type"] == "ready"
        for _ in range(rounds):
            ws.send_text("speech_start")
            ws.send_bytes(bytes(1280))
            ws.send_text("speech_end")
            while True:
                event = ws.receive_json()
                seen.append(event["type"])
                if event["type"] == "complete":
                    ws.send_text(json.dumps({"type": "playback.done", "turn": event["turn"]}))
                if event["type"] in ("complete", "input.retry"):
                    break
    return histories, seen


def test_idle_timeout_keeps_the_conversation(monkeypatch):
    provider = Provider("idles out", "idles out", "works")
    histories, seen = talk(monkeypatch, provider, 3)
    assert [q for q, _ in histories] == ["question 1", "question 2", "question 3"]
    assert [m["content"] for m in histories[2][1]] == [
        "question 1", "reply to question 1", "question 2", "reply to question 2"]
    assert "input.retry" not in seen and provider.opened == 3


def test_one_stream_is_reused_while_it_lives(monkeypatch):
    provider = Provider("works")
    histories, _ = talk(monkeypatch, provider, 3)
    assert len(histories) == 3 and provider.opened == 1


@pytest.mark.parametrize("trouble", [["dies while speaking"], ["idles out", "refused"]])
def test_a_lost_question_can_be_asked_again(monkeypatch, trouble):
    provider = Provider(*trouble, "works")
    histories, seen = talk(monkeypatch, provider, len(trouble) + 1)
    assert seen.count("input.retry") == 1 and seen[-1] == "complete"
    assert histories[-1][0] == f"question {len(trouble) + 1}"


@pytest.mark.parametrize("question", ["Sir, आज हमें वो पढ़ना है LLMs के बारे में।", "मुझे Newton's Law of Motions बता दो।"])
def test_homepage_does_not_assign_filtration(question):
    prompt = tutor_prompt(None, None, question, filtration=True, any_topic=True)
    assert "Active lesson" not in prompt and "Teach exactly the subject they ask about" in prompt
    assert "Never steer another question towards filtration" in prompt
    assert "Active lesson: Chemistry" in tutor_prompt(None, None, question, filtration=True)


@pytest.mark.parametrize("question,brief", [
    ("जो भी समझाना वो short में समझाना", True), ("Explain briefly", True), ("संक्षेप में बताओ", True),
    ("What is a short circuit?", False), ("How do I find the shortest path?", False),
])
def test_short_answers_when_asked(question, brief):
    assert ("at most three short sentences" in tutor_prompt(None, None, question)) is brief
