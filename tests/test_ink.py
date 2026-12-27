import re
from pathlib import Path

from apps.api.playground import Board, SKETCH_SYMBOLS, ground_sketch, parse_cue


def test_symbol_library_matches_browser():
    paths = Path("apps/web/src/studio/visuals/inkPaths.ts").read_text(encoding="utf8")
    assert set(re.findall("^  ([a-z]+):'M", paths, re.M)) == set(SKETCH_SYMBOLS)


def test_sketch_selection_and_grounding():
    cue = dict(parse_cue("sketch:Sun > leaf | Light reaches a leaf"), index=0, offset=10)
    assert cue["symbols"] == ["sun", "leaf"]
    assert ground_sketch(cue, "Sunlight hits leaves") == cue
    assert ground_sketch(cue, "सूरज की धूप पत्ती पर पड़ती है।") == cue
    fallback = ground_sketch(cue, "Now the roots take in water.")
    assert fallback == dict(kind="step", labels=["Now the roots take in water."], index=0, offset=10)
    board = Board()
    item = board.publish(3, cue)
    assert "Light reaches a leaf" in board.selection(item["ids"][0])


def test_sketch_caption_fallback_and_invalid_input():
    for spec in ["unknown", "sun>water>tree>air", "constructor", ""]:
        assert parse_cue("sketch:" + spec + "|Text") == dict(kind="step", labels=["Text"])
    for body in ["cloud", "sun|", "sun|a|b", "sun|<script>", "sun|" + "x"*81]:
        assert parse_cue("sketch:" + body) is None
