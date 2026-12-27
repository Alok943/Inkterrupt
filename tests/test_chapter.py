"""Chapter progression, hidden answers and the tutor's visible context."""
import json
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
