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
