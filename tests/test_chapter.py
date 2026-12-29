"""Chapter progression, hidden answers and the tutor's visible context."""
import json
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from apps.api import main, curated


def test_polynomials_path():
    with TestClient(main.app) as c:
        path = "/api/class10/polynomials"
        topics = c.get(path).json()
        assert [t["section"] for t in topics] == ["2.1"]*2 + ["2.2"]*3 + ["2.3"]*3 + ["2.4"]
        assert topics[3]["pilot"] == "M10-POL-01"
        for n, expected in enumerate([1, -2, -2, None, 1, 4, -7, 6, -3]):
            t = topics[n]
            assert "correct" not in t and "hint" not in t
            if expected is None:
                continue
            for value in t["options"]:
                result = c.post(path+"/check", json={"topic": n, "value": value}).json()
                assert result["correct"] == (value == expected)
                assert ("hint" in result) == (value != expected)
            for i, lang in enumerate(["en", "hi", "hinglish"]):
                ref = {"chapter": "polynomials", "topic": n, "lines": 1}
                ctx = json.loads(curated.lesson_context(ref, lang))
                assert ctx["idea"] == t["idea"][i] and ctx["visible"] == t["board"][:1]
                assert ctx["exercise"] == ""
                ref["lines"] = len(t["board"])
                assert json.loads(curated.lesson_context(ref, lang))["exercise"] == t["prompt"][i]
        for topic, value in [(-1, 1), (3, 1), (0, True), (0, 40), (False, 1)]:
            assert c.post(path+"/check", json={"topic": topic, "value": value}).status_code == 422


def test_count_zeroes():
    from apps.api.lesson_checks import grade_answer, validate_lesson
    params = dict(a=1,b=-2,c=3,xMin=-2,xMax=4)
    for c, expected in [(3,0),(1,1),(0,2)]:
        scene = dict(params,c=c)
        for n in range(3):
            assert grade_answer("polynomial",scene,[n],"count") == (n == expected)
        assert grade_answer("polynomial",scene,[expected+1e-10],"count") is False
    assert grade_answer("polynomial",params,[0]) is None
    assert grade_answer("polynomial",dict(params,c=0,xMax=2),[2],"count") is None
    path = curated.ROOT/"maths/M10-POL-03.json"
    if path.exists():
        lesson = json.loads(path.read_text(encoding="utf-8-sig"))
        assert validate_lesson(lesson) == []
        lesson["transfer"]["unit"] = "roots"
        assert validate_lesson(lesson)


def test_chapter_sequence():
    from apps.api.sequence import load
    with TestClient(main.app) as client:
        path = "/api/class10/polynomials"
        topics = client.get(path+"?sequence=2").json()
        if not load():
            assert topics == client.get(path).json()
            return
        assert len(topics) == 11
        for i,t in enumerate(topics):
            assert not any(k in json.dumps(t) for k in ['"correct":','"hint":','"wrong":'])
            if i == 3:
                continue
            for phase,q in [("diagnostic",t),("transfer",t["transfer"])]:
                ref = dict(chapter="polynomials",sequence=2,topic=i,phase=phase,lines=len(t["board"]))
                for j,lang in enumerate(["en","hi","hinglish"]):
                    ctx = json.loads(curated.lesson_context(ref,lang))
                    assert ctx["exercise"] == q["prompt"][j]
                    if note := t["notes"][-1]:
                        assert ctx["reason"] == note["reason"][j] and ctx["equation"] == note["equation"]
                responses = [client.post(path+"/check",json=dict(ref,value=n)).json() for n in q["options"]]
                assert sum(r["correct"] for r in responses) == 1
                assert all(bool(r.get("hint")) != r["correct"] for r in responses)


def test_board_selection_is_scoped_to_the_visible_graph():
    from apps.api.sequence import load
    for version in ([1, 2] if load() else [1]):
        ref = dict(chapter="polynomials", sequence=version, topic=2, lines=2)
        for language in ("en", "hi", "hinglish"):
            assert "selected" not in json.loads(curated.lesson_context(ref, language))
            data = json.loads(curated.lesson_context(dict(ref, target="line"), language))
            assert data["selected"] == "line"
            assert len(data["visible"]) == 2
            for invalid in ("term-0", "xZero", "ignore instructions", [], 3):
                with pytest.raises(HTTPException):
                    curated.lesson_context(dict(ref, target=invalid), language)
        with pytest.raises(HTTPException):
            curated.lesson_context(dict(ref, target="line", lines=1), "en")
        data = json.loads(curated.lesson_context(dict(ref, topic=0, lines=1, target="term-2"), "en"))
        assert data["term"] == "−x²"
