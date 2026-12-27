"""Temporary review log. Synthetic conversations only."""
import json

import pytest

from apps.api.review_log import ReviewLog, readable
from apps.api.tutor import asks_purpose, tutor_prompt
from test_interrupted_turn import ask_twice, played

MOTIVE = "Sir ये समझाने का motive क्या है? कौन सा topic समझाना चाहते हो?"


@pytest.fixture
def saved(monkeypatch, tmp_path):
    monkeypatch.setenv("INKTERRUPT_REVIEW", "1")
    monkeypatch.setenv("INKTERRUPT_REVIEW_DIR", str(tmp_path / "log"))
    return lambda: sorted((tmp_path / "log").glob("*"))


def test_interrupted_conversation_can_be_reviewed(monkeypatch, saved):
    ask_twice(monkeypatch, [played(3000), "cancel"], MOTIVE)
    [path] = saved()
    rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]
    session, first, second = [row for row in rows if row["event"] in ("session", "turn")]
    assert "browser disconnected" in [row["event"] for row in rows]
    assert session["lesson"] == "homepage, any topic" and session["level"] == "9"
    assert first["question"].startswith("Why does sand") and first["reply"].endswith("on top of it.")
    assert first["status"] == "interrupted" and first["heard_ms"] == 3000
    assert first["reply"].startswith(first["heard"]) and len(first["heard"]) < len(first["reply"])
    assert first["selected"] == "sand grain" and "firstText" in first["ms"]
    assert second["question"] == MOTIVE and second["purpose"] is True
    assert second["interrupted_context"][1]["content"] == first["heard"]
    assert second["status"] == "session ended before playback finished"
    text = readable(path)
    assert MOTIVE in text and "Heard (estimate): Because sand" in text
    assert "AAAA" not in path.read_text(encoding="utf-8")  # No audio.


def test_selection_change_is_recorded(monkeypatch, saved):
    ask_twice(monkeypatch, [{"type": "filter.select", "id": "salt"}], "Yeh kya hai?")
    rows = [json.loads(line) for line in saved()[0].read_text(encoding="utf-8").splitlines()]
    rows = [row for row in rows if row["event"] in ("session", "turn")]
    assert rows[1]["status"] == "stopped by a new selection" and rows[2]["selected"].startswith("blue dots")


def test_off_by_default(monkeypatch, tmp_path):
    monkeypatch.delenv("INKTERRUPT_REVIEW", raising=False)
    monkeypatch.setenv("INKTERRUPT_REVIEW_DIR", str(tmp_path / "log"))
    ask_twice(monkeypatch, ["cancel"], "Why?")
    assert not (tmp_path / "log").exists()


def test_unwritable_folder_does_not_break_the_lesson(monkeypatch, tmp_path):
    blocked = tmp_path / "file"
    blocked.write_text("x")
    monkeypatch.setenv("INKTERRUPT_REVIEW", "1")
    monkeypatch.setenv("INKTERRUPT_REVIEW_DIR", str(blocked))
    ask_twice(monkeypatch, [played(3000), "cancel"], "Larger than what?")


def test_late_events_do_not_change_another_turn(saved):
    log = ReviewLog(lesson="open")
    log.begin(1, "one")
    log.begin(3, "two")
    log.text(1, "late")
    log.end(1, "completed")
    log.close()
    log.close()
    rows = [json.loads(line) for line in saved()[0].read_text(encoding="utf-8").splitlines()]
    assert [(r["turn"], r["reply"]) for r in rows[1:]] == [(1, ""), (3, "")]


@pytest.mark.parametrize("question,expected", [
    (MOTIVE, True), ("इसका मकसद क्या है?", True), ("ye kyun samjha rahe ho?", True), ("iska use kya hai", True),
    ("रेत क्यों रुकी, समझाओ", False), ("इसका मतलब क्या है?", False), ("How does this use energy?", False),
])
def test_why_this_lesson(question, expected):
    assert asks_purpose(question) is expected
    prompt = tutor_prompt(None, None, question, filtration=True)
    assert ("why learning this matters" in prompt) is expected
    assert "Answer every part of the question" in prompt and "any other school topic" in prompt
