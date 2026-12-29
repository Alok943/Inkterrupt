"""The eleven topic lessons: answers stay on the server, narration never calls out by itself.

The lesson pack is private, so these tests skip on a checkout without it. They name no
answers themselves: keys are read from the pack and checked against arithmetic.
"""
import copy
import json
import wave

import pytest
from fastapi.testclient import TestClient

from apps.api import course, http_voice, main
from apps.api.curated import lesson_context
from tools import cache_course_voice as voice

pytestmark = pytest.mark.skipif(not course.PACK.exists(), reason="Private lesson pack not present")
client = TestClient(main.app)
SECRET = ("answer", "verify", "hints\": [", "wrong", "right", "reveal", "fallback")


@pytest.fixture(autouse=True)
def folders(tmp_path, monkeypatch):
    """No test reads or writes the real narration, and no test can reach the key."""
    audio, chapter = tmp_path / "audio", tmp_path / "chapter"
    chapter.mkdir()
    monkeypatch.setenv("INKTERRUPT_COURSE_AUDIO", str(audio))
    monkeypatch.setattr(voice, "CHAPTER_CACHE", chapter)
    monkeypatch.setattr(voice, "FIXES", tmp_path / "pronunciation.json")
    monkeypatch.setattr(main, "key", lambda: pytest.fail("the key was read"))

    async def forbidden(*_args, **_kwargs):
        pytest.fail("speech was requested")

    monkeypatch.setattr(http_voice, "_synthesize", forbidden)
    return audio, chapter


def pack():
    return course.load()


def steps(kind="ask"):
    return [(t["n"], i, s) for t in pack() for i, s in enumerate(t["steps"]) if s["kind"] == kind]


def check(topic, step, **body):
    return client.post("/api/class10/course/check", json={"topic": topic, "step": step, **body})


def right(step):
    return {{"choice": "choice", "number": "value", "pick": "picks"}[step["type"]]: step["answer"]}


def wrong(step, key):
    if step["type"] == "choice":
        return {"choice": int(key)}
    if step["type"] == "pick":
        return {"picks": [int(x) for x in key.split(",")]}
    return {"value": float(key)}


def pcm_wave(path, seconds=1, sample=b"\x10\x00"):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as clip:
        clip.setparams((1, 2, 24000, 0, "NONE", ""))
        clip.writeframes(sample * int(24000 * seconds))


def fake_speech(monkeypatch, sent, fail_at=None):
    async def speak(_client, secret, model, speaker, upbeat, text, output, language):
        assert (secret, model, upbeat, language) == ("test-key", "bulbul:v4-pro", False, "hi-IN")
        if len(sent) == fail_at:
            raise RuntimeError("provider down")
        sent.append(text)
        output.put_nowait(b"\x10\x00" * 6000)

    monkeypatch.setattr(main, "key", lambda: "test-key")
    monkeypatch.setattr(http_voice, "_synthesize", speak)


def test_every_topic_of_the_chapter_is_a_lesson_that_teaches_before_testing():
    contents = client.get("/api/class10/course").json()
    assert [t["n"] for t in contents["topics"] if t["kind"] == "lesson"] == list(range(1, 12))
    assert [t["n"] for t in pack()] == list(range(1, 12))
    for topic in pack():
        kinds = [s["kind"] for s in topic["steps"]]
        assert kinds[:2] == ["teach", "teach"] and kinds[-1] == "teach"
        asked = [s for s in topic["steps"] if s["kind"] == "ask"]
        assert sum(bool(s.get("practice")) for s in asked) >= 3
        assert all(len(s["hints"]) == 2 for s in asked)
        assert {s["section"] for s in topic["steps"]} >= {
            "The problem", "Before we start", "The idea", "Worked examples", "Together", "Your turn", "Recap"}


@pytest.mark.parametrize("number", range(1, 12))
def test_the_public_lesson_holds_no_answers_hints_or_feedback(number):
    body = client.get(f"/api/class10/course/{number}").text
    data = json.loads(body)
    for step, source in zip(data["steps"], course.find(number)["steps"]):
        if step["kind"] != "ask":
            continue
        assert not set(step) & {"answer", "verify", "right", "reveal", "wrong", "fallback"}
        assert step["hints"] == len(source["hints"])
        for text in [source["right"], *source["hints"], *source["wrong"].values()]:
            assert json.dumps(text, ensure_ascii=False)[1:-1] not in body
    assert data["narrated"] == 0 and "audio" not in body


def test_every_question_accepts_its_answer_and_explains_each_mistake():
    for topic, index, step in steps():
        solved = check(topic, index, **right(step)).json()
        assert solved["correct"] is True and solved["line"]["say"] == step["right"]
        assert solved["reveal"] == step["reveal"]
        for key, message in step["wrong"].items():
            missed = check(topic, index, **wrong(step, key)).json()
            assert missed == {"correct": False, "line": {"say": message}}
        for level, hint in enumerate(step["hints"]):
            assert check(topic, index, action="hint", level=level).json() == {"line": {"say": hint}}
        assert check(topic, index, action="show").json()["reveal"] == step["reveal"]
        if step["type"] == "number":
            assert check(topic, index, value=step["answer"] + 977).json()["line"]["say"] == step["fallback"]


def test_bad_requests_are_refused():
    topic, index, step = next(x for x in steps() if x[2]["type"] == "number")
    for body in ({"value": "4"}, {"value": True}, {"value": 1e9}, {}, {"action": "hint", "level": 9},
                 {"action": "reset"}):
        assert check(topic, index, **body).status_code == 422
    assert check(topic, 0, value=1).status_code == 422
    assert check(12, 0, value=1).status_code == 404
    assert client.get("/api/class10/course/12").status_code == 404


@pytest.mark.parametrize("damage", [
    lambda s: s.update(answer=s["answer"] + 1),
    lambda s: s.pop("verify"),
    lambda s: s.update(hints=[]),
])
def test_a_wrong_key_or_missing_help_is_refused(damage):
    topics = copy.deepcopy(pack())
    damage(next(s for s in topics[0]["steps"] if s["kind"] == "ask" and s["type"] == "number"))
    with pytest.raises(ValueError):
        course.check_pack(topics)


@pytest.mark.parametrize("kind", ["sum", "product", "pairs", "other", "zero", "picks", "at"])
def test_each_kind_of_arithmetic_check_catches_a_wrong_key(kind):
    topics = copy.deepcopy(pack())
    step = next(s for t in topics for s in t["steps"] if kind in s.get("verify", {}))
    step["answer"] = step["answer"][:-1] if isinstance(step["answer"], list) else step["answer"] + 1
    with pytest.raises(ValueError, match="arithmetic"):
        course.check_pack(topics)


def test_a_point_drawn_off_its_curve_is_refused():
    topics = copy.deepcopy(pack())
    graph = next(i for t in topics for s in t["steps"] for i in s.get("board", []) if i["type"] == "graph")
    graph["marks"] = [[0, 999]]
    with pytest.raises(ValueError, match="curve"):
        course.check_pack(topics)


def test_every_listed_mistake_can_actually_be_made():
    for _, _, step in steps():
        for key in step["wrong"]:
            if step["type"] == "number":
                assert f"{float(key):g}" == key and float(key) != step["answer"]
            elif step["type"] == "pick":
                picks = [int(x) for x in key.split(",")]
                assert picks == sorted(set(picks)) and picks != step["answer"]
                assert all(0 <= i < len(step["options"]) for i in picks)


def test_each_lesson_leads_to_the_next_and_the_last_one_ends():
    assert [client.get(f"/api/class10/course/{n}").json()["next"] for n in range(1, 12)] == [*range(2, 12), None]


def test_the_tutor_is_told_which_graph_the_learner_sees():
    topic = course.find(3)
    index = next(i for i, s in enumerate(topic["steps"]) if any(x["type"] == "graph" for x in s.get("board", [])))
    ref = {"chapter": "course", "topic": 3, "step": index, "line": 0, "target": "board", "solved": False}
    assert "graph of y = " in lesson_context(ref, "en")


def test_narration_text_may_not_use_board_symbols():
    topics = copy.deepcopy(pack())
    topics[0]["steps"][0]["lines"][0]["say"] = "x² − 4"
    with pytest.raises(ValueError, match="board symbols"):
        course.check_pack(topics)


def test_tutor_context_shows_only_what_the_learner_can_see():
    topic, index, step = steps()[0]
    ref = {"chapter": "course", "topic": topic, "step": index, "line": 0, "target": "board", "solved": False}
    hidden = json.loads(lesson_context(ref, "hinglish"))
    assert hidden["exercise"] == step["prompt"] and hidden["finding"] == ""
    assert step["right"] not in json.dumps(hidden, ensure_ascii=False)
    assert json.loads(lesson_context({**ref, "solved": True}, "hinglish"))["finding"] == step["right"]
    taught = {"chapter": "course", "topic": 1, "step": 0, "line": 0, "target": "bill"}
    assert "3x² + 2x − x² + 5" in json.loads(lesson_context(taught, "en"))["selected"]
    for change in ({"target": "tiles"}, {"target": "answer"}, {"step": 99}, {"line": -1}, {"topic": "1"}):
        with pytest.raises(course.HTTPException):
            lesson_context({**taught, **change}, "en")


def test_dry_run_counts_clips_and_spends_nothing(folders, capsys):
    audio, _ = folders
    voice.run(list(voice.DEFAULT))
    out = capsys.readouterr().out
    unique = {t for topic in pack()[:2] for t in course.spoken(topic)}
    assert f"still to generate (paid): {len(unique)} clips" in out and "Dry run" in out
    assert not audio.exists()


REAL_FIXES = voice.FIXES


def test_recorded_narration_still_matches_every_spoken_line(monkeypatch, capsys):
    """Recorded sentences are frozen: changing one would need a new paid clip. Reads only."""
    monkeypatch.delenv("INKTERRUPT_COURSE_AUDIO")
    monkeypatch.setattr(voice, "FIXES", REAL_FIXES)
    if not (course.AUDIO / "manifest.json").exists():
        pytest.skip("Narration has not been recorded here")
    voice.run([1, 2], check=True)
    assert "clips verified" in capsys.readouterr().out


def test_a_later_topic_is_bought_only_when_it_is_named(folders, monkeypatch):
    assert voice.DEFAULT == (1, 2)
    sent = []
    fake_speech(monkeypatch, sent)
    voice.run(list(voice.DEFAULT), spend=True)
    later = {t for topic in pack()[2:] for t in course.spoken(topic)}
    earlier = {t for topic in pack()[:2] for t in course.spoken(topic)}
    assert set(sent) == earlier and not set(sent) & (later - earlier)
    sent.clear()
    voice.run([3], spend=True)
    assert set(sent) == set(course.spoken(course.find(3))) - earlier
    assert client.get("/api/class10/course/3").json()["narrated"] == len(set(course.spoken(course.find(3))))
    assert client.get("/api/class10/course/4").json()["narrated"] < len(set(course.spoken(course.find(4))))
    with pytest.raises(SystemExit, match="numbered 1 to 11"):
        voice.run([12], spend=True)


def test_generation_reuses_chapter_clips_and_never_buys_one_twice(folders, monkeypatch, capsys):
    audio, chapter = folders
    lines = list(dict.fromkeys(course.spoken(pack()[0])))
    cached = voice.name(lines[1], voice.speaker())
    pcm_wave(chapter / cached)
    sent = []
    fake_speech(monkeypatch, sent)
    voice.run([1], spend=True)
    assert lines[1] not in sent and len(sent) == len(lines) - 1
    assert (audio / cached).is_file()
    served = client.get("/api/class10/course/1").json()
    assert served["narrated"] == served["lines"] == len(lines)
    url = served["steps"][0]["lines"][0]["audio"]
    got = client.get(url)
    assert got.status_code == 200 and got.headers["content-type"] == "audio/wav"
    assert client.get("/api/class10/course/2").json()["narrated"] == 0

    sent.clear()
    voice.run([1], spend=True)
    assert sent == []
    voice.run([1], check=True)
    assert "verified" in capsys.readouterr().out
    voice.run([2], spend=True)
    voice.run([1, 2], check=True)


def test_a_respelling_buys_one_clip_and_keeps_the_caption(folders, monkeypatch, capsys):
    audio, _ = folders
    sent = []
    fake_speech(monkeypatch, sent)
    voice.run([1], spend=True)
    caption = next(course.spoken(pack()[0]))
    first = course.clips()[caption]
    voice.FIXES.write_text(json.dumps({caption: caption + " आ"}, ensure_ascii=False), encoding="utf-8")
    voice.run([1], check=True)
    assert "1 pronunciation fixes not recorded yet" in capsys.readouterr().out
    assert course.clips()[caption] == first

    sent.clear()
    voice.run([1], spend=True)
    assert sent == [caption + " आ"]
    assert course.clips()[caption] != first and (audio / first).is_file()
    served = client.get("/api/class10/course/1").json()
    assert served["steps"][0]["lines"][0]["say"] == caption and served["narrated"] == served["lines"]
    voice.FIXES.write_text(json.dumps({"not a lesson sentence": "x"}), encoding="utf-8")
    with pytest.raises(SystemExit, match="does not match"):
        voice.run([1])


def test_an_interrupted_run_keeps_what_it_paid_for(folders, monkeypatch):
    audio, _ = folders
    sent = []
    fake_speech(monkeypatch, sent, fail_at=3)
    with pytest.raises(RuntimeError):
        voice.run([1], spend=True)
    assert len(course.clips()) == 3 and not (audio / ".generating").exists()
    first, more = list(sent), []
    fake_speech(monkeypatch, more)
    voice.run([1], spend=True)
    assert not set(first) & set(more)
    assert len(first) + len(more) == len(set(course.spoken(pack()[0])))


def test_two_runs_cannot_spend_at_once(folders, monkeypatch):
    audio, _ = folders
    audio.mkdir()
    (audio / ".generating").touch()
    fake_speech(monkeypatch, [])
    with pytest.raises(SystemExit, match="Another run"):
        voice.run([1], spend=True)


def test_a_broken_clip_is_not_counted_and_is_reported(folders):
    audio, _ = folders
    text = next(course.spoken(pack()[0]))
    name = voice.name(text, voice.speaker())
    audio.mkdir()
    (audio / name).write_bytes(b"not audio")
    assert voice.seconds(audio / name) is None
    with pytest.raises(SystemExit, match="missing"):
        voice.run([1], check=True)


@pytest.mark.parametrize("name", ["manifest.json", "..%2FPOL-course.json", "0" * 24 + ".wav", "clip.wav"])
def test_the_audio_route_serves_clips_only(folders, name):
    audio, _ = folders
    pcm_wave(audio / "clip.wav")
    (audio / "manifest.json").write_text("{}", encoding="utf-8")
    assert client.get("/api/class10/course/audio/" + name).status_code in (404, 422)


def test_the_module_cannot_call_a_speech_provider():
    source = course.__file__
    text = open(source, encoding="utf-8").read()
    assert not any(word in text for word in ("http_voice", "httpx", "sarvam", "_synthesize", "key("))
