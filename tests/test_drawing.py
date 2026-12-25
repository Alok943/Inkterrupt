from itertools import product
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from starlette.datastructures import QueryParams

from apps.api import main
from apps.api.drawing import drawing_step


@pytest.mark.parametrize("a,b", list(product(range(0, 81, 20), repeat=2)))
def test_plot(a, b):
    step = drawing_step(QueryParams(f"plot={a},{b}&original=40,0"))
    assert step.focus("why?") == ("first" if a != 40 else "second")
    assert step.focus("first point?") == "first"
    prompt = main.tutor_prompt(step, None, "why?")
    assert f"{a} m at 20 s, {b} m at 40 s" in prompt
    assert ("Both points match" in prompt) == (a == b == 40)
    assert ("Invite one correction" in prompt) == (a != 40 or b != 40)
    assert ("Earlier submission" in prompt) == ((a, b) != (40, 0))
    assert "practical everyday example" in main.tutor_prompt(step, None, "Why study motion?")


@pytest.mark.parametrize("query", [
    "plot=40,0", "original=40,0", "plot=40,20&original=NaN,0",
    "plot=40,20&original=40,0&at=200", "plot=40,20&plot=20,0&original=40,0",
    "plot=40,90&original=40,0", "plot=-20,0&original=40,0",
    "plot=40,0&original=40,0&answer=0", "plot=40,0&original=40,0&step=practice",
])
def test_bad_drawings_rejected_before_provider(query):
    with patch.object(main, "key", side_effect=AssertionError), TestClient(main.app) as browser:
        with browser.websocket_connect("/ws?" + query, headers={"origin": "http://127.0.0.1:8765"}) as ws:
            assert ws.receive()["code"] == 1008
