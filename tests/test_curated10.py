"""Integration checks for the two local Class 10 content packs."""
import json
import pytest
from fastapi.testclient import TestClient
from apps.api import main, curated


@pytest.mark.parametrize("code,key,wrong,expected", [
    ("S10-OPT-01", "b", "a", [35]),
    ("M10-POL-01", "c", "b", [3, -3]),
])
@pytest.mark.parametrize("assisted", [False, True])
@pytest.mark.parametrize("check_help", [False, True])
def test_pilot(code, key, wrong, expected, assisted, check_help):
    if not (curated.ROOT / curated.PILOTS[code][0] / (code+".json")).is_file():
        pytest.skip("private pilot pack unavailable")
    with TestClient(main.app) as c:
        assert code in c.get("/api/class10/available").json()
        r = c.post(f"/api/class10/{code}/start")
        assert r.status_code == 200
        lesson = r.json()
        assert set(lesson) == {"session","id","scene","steps","check"}
        assert set(lesson["check"]) == {"prompt","unit","choices"}
        assert all(set(c) == {"id","value"} for c in lesson["check"]["choices"])
        assert all(set(s["speech"]) == {"en","hi","hinglish"} for s in lesson["steps"])
        sid = lesson["session"]

        def grade(stage, **kw):
            return c.post("/api/class10/grade", json=dict(session=sid,stage=stage,**kw))

        assert grade("transfer",values=expected).status_code == 409
        assert grade("check",choice="unlisted").status_code == 422
        assert grade("check",choice=key,values=expected).status_code == 422
        assert grade("check",choice=wrong).json()["correct"] is False
        before = curated.pilot_summary(code, check_help)
        if check_help:
            curated.lesson_context(dict(session=sid, step=0, target=lesson["steps"][0]["target"]), "en")
        result = grade("check",choice=key).json()
        assert result["correct"] and set(result["transfer"]) == {"params","prompt"}
        assert grade("check",choice=key).status_code == 409
        if assisted:
            ref = dict(session=sid, step=0, target=lesson["steps"][0]["target"])
            context = json.loads(curated.lesson_context(ref,"hi"))
            assert context["params"] == result["transfer"]["params"]
            assert context["visible"] == result["transfer"]["prompt"]["hi"]
        end = grade("transfer",values=expected).json()
        assert end["correct"] and end["independent"] is not assisted
        assert grade("transfer",values=expected).status_code == 409
        after = curated.pilot_summary(code, check_help)
        for metric in ("started_transfer", "completed"):
            assert after[metric] == before[metric] + 1
        assert after["first_independent"] == before["first_independent"] + int(not assisted)
        assert after["cost_per_success"] is None
        if not assisted:
            assert curated.pilot_summary(code, check_help, 10)["cost_per_success"] == 10 / after["first_independent"]
        curated.sessions.pop(sid)


def test_missing_pack_and_stale_session():
    with TestClient(main.app) as c:
        assert c.post("/api/class10/unknown/start").status_code == 404
        assert c.post("/api/class10/grade",json={"session":"old","stage":"check"}).status_code == 410



def test_missing_content(monkeypatch, tmp_path):
    monkeypatch.setattr(curated, "ROOT", tmp_path)
    with TestClient(main.app) as client:
        assert client.get("/api/class10/available").json() == []
        assert client.post("/api/class10/S10-OPT-01/start").status_code == 503
