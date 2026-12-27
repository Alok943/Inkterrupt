"""Offline checks of curated answers. Every expected value here is worked out by hand."""
from copy import deepcopy
import math

import pytest

from apps.api.lesson_checks import grade_answer, validate_lesson, verified_marks
from apps.api.playground import parse_plot

NAN, INF = math.nan, math.inf


def poly(a, b, c, lo=-10, hi=10):
    return {"a": a, "b": b, "c": c, "xMin": lo, "xMax": hi}


def lesson(kind, params, choices, key, other, expected):
    unit = {"mirror": "deg", "polynomial": "roots"}[kind]
    return {"version": 1, "scene": {"kind": kind, "params": params},
            "check": {"choices": [{"id": i, "value": v} for i, v in choices], "key": key, "unit": unit},
            "transfer": {"params": other, "expected": expected, "unit": unit}}


MIRROR = lesson("mirror", {"surfaceDeg": 30}, [("a", [30]), ("b", [60]), ("c", [90])], "b", {"surfaceDeg": 55}, [35])
ZEROS = lesson("polynomial", poly(1, 0, -4, -3, 3), [("a", [-4]), ("b", [-2, 2]), ("c", [2])], "b",
               poly(1, 0, -9, -4, 4), [-3, 3])


def changed(base, path, value):
    result = deepcopy(base)
    *parents, last = path
    target = result
    for name in parents:
        target = target[name]
    target[last] = value
    return result


def test_both_pilots_pass_and_are_not_modified():
    for pilot in (MIRROR, ZEROS):
        before = deepcopy(pilot)
        assert validate_lesson(pilot) == []
        assert pilot == before


@pytest.mark.parametrize("params,values,expected", [
    ({"surfaceDeg": 30}, [60], True), ({"surfaceDeg": 30}, [30], False), ({"surfaceDeg": 55}, [35], True),
    ({"surfaceDeg": 30.1}, [59.9], True), ({"surfaceDeg": 30}, [60.01], False), ({"surfaceDeg": 30}, [-60], False),
    # Two angles do not say which is the answer.
    ({"surfaceDeg": 30}, [30, 60], None), ({"surfaceDeg": 30}, [60, 60], None),
    ({"surfaceDeg": 0}, [90], None), ({"surfaceDeg": 90}, [0], None), ({"surfaceDeg": 120}, [-30], None),
    ({"surfaceDeg": True}, [89], None), ({"surfaceDeg": "30"}, [60], None), ({"surfaceDeg": NAN}, [60], None),
    ({"surfaceDeg": 30, "normalDeg": 30}, [60], None), ({}, [60], None), (None, [60], None),
])
def test_mirror(params, values, expected):
    assert grade_answer("mirror", params, values) is expected


@pytest.mark.parametrize("params,values,expected", [
    (poly(1, 0, -4), [-2, 2], True), (poly(1, 0, -4), [2, -2], True), (poly(1, 0, -4), (2.0, -2), True),
    (poly(1, 0, -4), [2], False), (poly(1, 0, -4), [-4], False), (poly(1, 0, -4), [-2, 2, -4], False),
    # A repeat is an error, even when the set of values looks right.
    (poly(1, 0, -4), [2, 2], False), (poly(1, 0, -4), [-2, 2, 2], False),
    (poly(1, 0, -9), [3, -3], True), (poly(-2, 2, 12), [3, -2], True), (poly(1, -0.3, 0.02), [0.1, 0.2], True),
    (poly(1, 0, 4), [-2, 2], None), (poly(1, -2, 1), [1, 1], None), (poly(1, -0.2, 0.01), [0.1, 0.1], None),
    (poly(0, 2, -4), [2], None), (poly(1, 0, -4, -1, 3), [-2, 2], None), (poly(1, 0, -4, -2, 2), [-2, 2], None),
    (poly(1, 0, -4, 3, -3), [-2, 2], None), (poly(INF, 0, -4), [-2, 2], None), (poly(1, 0, 10**400), [1, 2], None),
    ({"a": 1, "b": 0, "c": -4}, [-2, 2], None),
    # Rounded irrational or repeating roots are ambiguous. A clear miss is still wrong.
    (poly(1, 0, -2), [-1.41, 1.41], None), (poly(1, 0, -2), [-math.sqrt(2), math.sqrt(2)], True),
    (poly(1, 0, -2), [-1.5, 1.5], False), (poly(1, 0, -2), [-1.41, 5], False), (poly(9, 0, -1), [-0.33, 0.33], None),
])
def test_roots(params, values, expected):
    assert grade_answer("polynomial", params, values) is expected


@pytest.mark.parametrize("values", [None, [], 60, "60", ["60"], [None], [True], [NAN], [INF], [[60]], {"a": 60}, [10**400]])
def test_unreadable_answers_are_not_graded(values):
    assert grade_answer("mirror", {"surfaceDeg": 30}, values) is None
    assert grade_answer("polynomial", poly(1, 0, -4), values) is None


@pytest.mark.parametrize("kind", ["lens", "", None, [], {}])
def test_unsupported_kind(kind):
    assert grade_answer(kind, {"surfaceDeg": 30}, [60]) is None
    assert validate_lesson(changed(MIRROR, ["scene", "kind"], kind)) == ["scene.kind: unsupported"]


@pytest.mark.parametrize("base,path,value,error", [
    # Changed numbers leave the stored key stale.
    (MIRROR, ["scene", "params", "surfaceDeg"], 60, "check.key: not the correct option"),
    (MIRROR, ["scene", "params", "surfaceDeg"], 40, "check.choices: 0 correct options, need exactly one"),
    (MIRROR, ["check", "key"], "a", "check.key: not the correct option"),
    (MIRROR, ["check", "key"], "z", "check.key: not a choice id"),
    (MIRROR, ["check", "key"], ["b"], "check.key: not a choice id"),
    (MIRROR, ["check", "unit"], "roots", "check.unit: must be deg"),
    (MIRROR, ["check", "choices", 0, "value"], [60.0], "check.choices[1].value: same as another choice"),
    (MIRROR, ["check", "choices", 0, "value"], [30, 60], "check.choices[0].value: cannot be graded"),
    (MIRROR, ["check", "choices", 0, "id"], "b", "check.choices[1].id: repeated"),
    (MIRROR, ["check", "choices", 0, "id"], {}, "check.choices[0].id: missing or malformed"),
    (MIRROR, ["check", "choices", 0], "a", "check.choices[0].value: must be a list of finite numbers"),
    (MIRROR, ["check", "choices"], [], "check.choices: need at least two"),
    (MIRROR, ["transfer", "expected"], [55], "transfer.expected: does not match its params"),
    (MIRROR, ["transfer", "params", "surfaceDeg"], 30, "transfer.params: same answer as the check"),
    (MIRROR, ["transfer", "params", "surfaceDeg"], NAN, "transfer.params: params must be finite numbers"),
    (MIRROR, ["version"], True, "version: must be 1"),
    (ZEROS, ["scene", "params", "c"], 4, "scene.params: the curve must have two distinct real roots"),
    (ZEROS, ["scene", "params", "c"], -1, "check.choices: 0 correct options, need exactly one"),
    (ZEROS, ["scene", "params", "xMax"], 1, "scene.params: both roots must lie inside the visible x range"),
    (ZEROS, ["check", "choices", 0, "value"], [2, -2], "check.choices: 2 correct options, need exactly one"),
    (ZEROS, ["check", "choices", 2, "value"], [2, 2], "check.choices[2].value: repeats a number"),
    (ZEROS, ["transfer", "expected"], [3], "transfer.expected: does not match its params"),
    (ZEROS, ["transfer", "expected"], [3, 3], "transfer.expected: does not match its params"),
    (ZEROS, ["transfer", "params"], poly(2, 0, -8), "transfer.params: same answer as the check"),
])
def test_wrong_lessons(base, path, value, error):
    assert error in validate_lesson(changed(base, path, value))


def test_swapped_roots_are_the_same_answer():
    swapped = changed(changed(ZEROS, ["check", "choices", 1, "value"], [2, -2]), ["transfer", "expected"], [3, -3])
    assert validate_lesson(swapped) == []


def test_intercept_must_be_visible():
    shifted = lesson("polynomial", poly(1, -10, 24, 3, 7), [("a", [4, 6]), ("b", [4])], "a", poly(1, 0, -9), [3, -3])
    assert validate_lesson(shifted) == ["scene.params: the y-intercept must be visible"]


@pytest.mark.parametrize("value", [None, [], "x", 5, {}, {"version": 1, "scene": []}])
def test_malformed_lessons_report_instead_of_raising(value):
    assert validate_lesson(value)


@pytest.mark.parametrize("section", ["scene", "check", "transfer"])
@pytest.mark.parametrize("value", [None, [], "x", 5, {}])
def test_malformed_sections_report_instead_of_raising(section, value):
    assert validate_lesson(changed(ZEROS, [section], value))


def test_tall_chart_does_not_excuse_a_wrong_point():
    # Integration: the parser now delegates to verified_marks, even on tall charts.
    assert parse_plot("y = x^2 | x:-100..100 | mark:0,100:Vertex")["plot"]["marks"] == []
    wrong = [{"x": 0, "y": 100}, {"x": 0, "y": 0.01}, {"x": 100, "y": 10040}]
    assert verified_marks("x^2", -100, 100, wrong) == []
    # The verdict on a point is the same in a short window.
    for hi in (3, 100, 1000):
        assert verified_marks("x^2", -hi, hi, [{"x": 2, "y": 4}, {"x": 1, "y": 1.2}]) == [{"x": 2, "y": 4}]


def test_y_is_recomputed():
    assert verified_marks("sqrt(x)", 0, 4, [{"x": 0.5, "y": 0.71}]) == [{"x": 0.5, "y": pytest.approx(math.sqrt(0.5))}]
    assert verified_marks("sin(x)", 0, 4, [{"x": math.pi, "y": 0}]) == [{"x": math.pi, "y": 0}]
    # 1.41 squared is 1.9881. A whole number claims to be exact.
    assert verified_marks("x^2", 0, 4, [{"x": 1.41, "y": 2}]) == []


def test_labels_never_survive():
    marks = [{"x": 1, "y": 0, "label": "Vertex"}, {"x": 2, "y": -1, "label": "<img onerror=x>", "kind": "maximum"},
             {"x": 1.0, "y": 0.0, "label": "Root"}]
    assert verified_marks("x^2 - 4x + 3", -1, 5, marks) == [{"x": 1, "y": 0}, {"x": 2, "y": -1}]


@pytest.mark.parametrize("expr,lo,hi,marks", [
    ("1/x", -5, 5, [{"x": 0, "y": 0}]), ("sqrt(x)", -5, 5, [{"x": -1, "y": 0}]), ("log(x)", -5, 5, [{"x": 0, "y": 0}]),
    ("x", 0, 1, [{"x": 2, "y": 2}]), ("x", 1, 0, [{"x": 0, "y": 0}]), ("x", NAN, 1, [{"x": 0, "y": 0}]),
    ("x", -INF, INF, [{"x": 0, "y": 0}]), ("x", 0, 1, None), ("x", 0, 1, [None, 5, [0, 0], {}, {"x": 0}]),
    ("x", 0, 1, [{"x": "0", "y": 0}, {"x": False, "y": 0}, {"x": 0, "y": NAN}]),
    ("__import__('os')", 0, 1, [{"x": 0, "y": 0}]), ("x.__class__", 0, 1, [{"x": 0, "y": 0}]),
    ("(" * 5000 + "x", 0, 1, [{"x": 0, "y": 0}]), ("", 0, 1, [{"x": 0, "y": 0}]), (None, 0, 1, [{"x": 0, "y": 0}]),
])
def test_unusable_plots_give_no_points(expr, lo, hi, marks):
    assert verified_marks(expr, lo, hi, marks) == []
