import pytest
from starlette.datastructures import QueryParams

from apps.api.main import guided_step, tutor_prompt


@pytest.mark.parametrize("query", [
    "at=401", "at=-1", "at=1&at=2", "at=201", "prediction=Falls",
    "at=199&prediction=Rises", "at=200&prediction=inject", "at=NaN",
])
def test_invalid_snapshot(query):
    with pytest.raises(ValueError):
        guided_step(QueryParams(query))


def test_visible_only():
    assert guided_step(QueryParams("voice=mohit")) is None
    def prompt(query):
        return tutor_prompt(guided_step(QueryParams(query)), None)
    assert "30 m" in prompt("at=100")
    assert "horizontal" not in prompt("at=200")
    assert "Do not reveal" in prompt("at=200")
    assert "60 m" in prompt("at=230&prediction=Falls")
    assert "90 to 120" in prompt("at=400&prediction=Stays+flat")
    assert "Falls" not in prompt("at=230&prediction=Falls")
    assert "negative" in prompt("at=230&prediction=Falls")


@pytest.mark.parametrize("args", ["answer=3", "at=200&answer=0", "at=399&prediction=Falls&answer=3",
                                  "at=400&prediction=Falls&answer=4", "at=400&prediction=Falls&answer=3&answer=0"])
def test_bad_answer(args):
    with pytest.raises(ValueError):
        guided_step(QueryParams(args))


def test_challenge_feedback():
    base = "at=400&prediction=Falls"
    def prompt(suffix):
        return tutor_prompt(guided_step(QueryParams(base + suffix)), None)
    assert "Hint without" in prompt("")
    for answer, expected in [(0, "Only the first"), (3, "Correct."), (12, "Subtract")]:
        msg = prompt(f"&answer={answer}")
        assert expected in msg and "Hint without" not in msg and f"chose {answer} m/s" in msg


@pytest.mark.parametrize("question", ["Why do we study motion?", "हम motion क्यों पढ़ते हैं?", "motion kyu padhte hain"])
def test_purpose_not_ride(question):
    prompt = tutor_prompt(guided_step(QueryParams("at=230&prediction=Falls")), None, question)
    assert "practical everyday example" in prompt and "cyclist" not in prompt and "60 m" not in prompt


def test_hint_gate():
    from apps.api.main import protect_answer
    line = "Line horizontal रहेगी, speed शून्य।"
    speed = "तीन मीटर प्रति सेकंड"
    assert protect_answer((20, None, None), line) != line
    assert protect_answer((20, "Falls", None), line) == line
    assert protect_answer((40, "Falls", None), speed) != speed
    assert protect_answer((40, "Falls", 12), speed) == speed


@pytest.mark.parametrize("step,reply,blocked", [
    ((20, None, None), "Line horizontal रहेगी, speed शून्य।", True),
    ((20, "Falls", None), "Line horizontal रहेगी, speed शून्य।", False),
    ((40, "Falls", None), "तीन मीटर प्रति सेकंड।", True),
    ((40, "Falls", 12), "तीन मीटर प्रति सेकंड।", False),
])
def test_caption_and_speech_gate(monkeypatch, step, reply, blocked):
    import asyncio
    from types import SimpleNamespace
    from apps.api import main

    async def model(**kwargs):
        async def chunks():
            for c in reply:
                yield SimpleNamespace(choices=[SimpleNamespace(delta=SimpleNamespace(content=c))])
        return chunks()

    queued = []
    async def speech(queue, *_args, **_kwargs):
        while (text := await queue.get()) is not None:
            queued.append(text)

    async def send(*args):
        pass

    monkeypatch.setenv("INKTERRUPT_HTTP_TTS_MODEL", "mock")
    monkeypatch.setenv("SARVAM_API_KEY", "mock")
    monkeypatch.setattr(main, "stream_reply", speech)
    client = SimpleNamespace(chat=SimpleNamespace(completions_v2=model))
    asyncio.run(main.answer(client, "why?", send, step=step))
    assert len(queued) == 1
    assert (queued[0] != reply) == blocked
