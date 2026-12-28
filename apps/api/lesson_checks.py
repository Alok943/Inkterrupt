"""Independent answer checks for curated lessons. Pure functions, no provider, socket or drawing code.

Answers are derived from the scene parameters. A stored key, a stored expected value and a
model's coordinates are claims to test, never inputs to the calculation.

validate_lesson() covers mathematical correctness only. It does not check translations, source
links, step wording or whether a step reveals the answer.
"""
from decimal import Decimal
from fractions import Fraction
import math
import re

from .playground import compile_expression

UNITS = {"mirror": "deg", "polynomial": "roots"}
PARAMS = {"mirror": {"surfaceDeg"}, "polynomial": {"a", "b", "c", "xMin", "xMax"}}
LIMIT = 1000  # Same x range as parse_plot().


def _number(value):
    """A finite float, or None. Strings and booleans are malformed, not numbers to coerce."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    try:
        value = float(value)
    except OverflowError:
        return None
    return value if math.isfinite(value) else None


def _numbers(values):
    """A non-empty list of finite floats, or None."""
    if not isinstance(values, (list, tuple)) or not values:
        return None
    numbers = [_number(v) for v in values]
    return None if None in numbers else numbers


def _rounds_to(claim, value):
    """The claim is the value, correct to the decimals shown. A whole number shows none."""
    exponent = Decimal(repr(claim)).normalize().as_tuple().exponent
    return exponent < 0 and abs(claim - value) <= 0.5 * 10.0 ** exponent * (1 + 1e-9)


def _sqrt(value):
    """An exact Fraction for a perfect square, otherwise a float."""
    top, bottom = math.isqrt(value.numerator), math.isqrt(value.denominator)
    if top * top == value.numerator and bottom * bottom == value.denominator:
        return Fraction(top, bottom)
    return math.sqrt(value)


def _answer(kind, params, unit=None):
    """The sorted correct values. Raises ValueError outside the supported domain."""
    if not isinstance(kind, str) or kind not in UNITS:
        raise ValueError("unsupported scene kind")
    if unit is not None and unit != UNITS[kind] and (kind, unit) != ("polynomial", "count"):
        raise ValueError("Unsupported unit")
    if not isinstance(params, dict) or set(params) != PARAMS[kind]:
        raise ValueError("params must be exactly " + ", ".join(sorted(PARAMS[kind])))
    numbers = {name: _number(value) for name, value in params.items()}
    if None in numbers.values():
        raise ValueError("params must be finite numbers")
    if any(abs(value) > LIMIT for value in numbers.values()):
        raise ValueError(f"params must be within {LIMIT}")
    # repr() keeps the authored decimal, so 0.1 means one tenth in the discriminant.
    exact = {name: Fraction(repr(value)) for name, value in numbers.items()}
    if kind == "mirror":
        if not 0 < exact["surfaceDeg"] < 90:
            raise ValueError("surfaceDeg must be between 0 and 90")
        return [90 - exact["surfaceDeg"]]
    a, b, c = exact["a"], exact["b"], exact["c"]
    if not a:
        raise ValueError("a must not be zero")
    discriminant = b * b - 4 * a * c
    if unit == "count":
        vertex = -b / (2 * a)
        margin = min(vertex - exact["xMin"], exact["xMax"] - vertex)
        if margin <= 0 or 4 * a * a * margin**2 <= discriminant:
            raise ValueError("vertex and all real zeros must be inside the visible x range")
        return [Fraction(int(discriminant >= 0) + int(discriminant > 0))]
    if discriminant <= 0:
        raise ValueError("the curve must have two distinct real roots")
    try:
        root = _sqrt(discriminant)
        roots = sorted([(-b - root) / (2 * a), (-b + root) / (2 * a)])
        shown = [float(value) for value in roots]
    except OverflowError:
        raise ValueError("roots are out of range") from None
    if not numbers["xMin"] < shown[0] < shown[1] < numbers["xMax"]:
        raise ValueError("both roots must lie inside the visible x range")
    return roots


def _match(claim, value):
    """True or False, or None when a rounded claim stands for a value no short decimal can equal."""
    typeable = isinstance(value, Fraction) and (value * 10**6).denominator == 1
    value = float(value)
    if math.isclose(claim, value, rel_tol=1e-9 if typeable else 1e-6, abs_tol=1e-9):
        return True
    return None if not typeable and _rounds_to(claim, value) else False


def grade_answer(kind, params, values, unit=None):
    """True, False, or None when the input is unsupported or ambiguous.

    kind and params are a scene's. values is a list of numbers. Root order is ignored, but a
    repeated root is a wrong answer, not a shorter one.
    """
    try:
        expected = _answer(kind, params, unit)
    except ValueError:
        return None
    claims = _numbers(values)
    if claims is None or (kind == "mirror" and len(claims) != 1):
        return None  # Two angles do not say which one is the answer.
    if len(claims) != len(expected):
        return False
    if unit == "count":
        return claims[0] == expected[0]
    results = [_match(claim, value) for claim, value in zip(sorted(claims), expected)]
    return False if False in results else None if None in results else True


def _same(a, b):
    return len(a) == len(b) and all(math.isclose(x, y, rel_tol=1e-9, abs_tol=1e-9)
                                    for x, y in zip(sorted(a), sorted(b)))


def _repeats(numbers):
    return any(_same([a], [b]) for i, a in enumerate(numbers) for b in numbers[i + 1:])


def _check_errors(kind, params, check):
    if not isinstance(check, dict):
        return ["check: missing or malformed"]
    errors = []
    if check.get("unit") != UNITS[kind] and (kind, check.get("unit")) != ("polynomial", "count"):
        errors.append(f"check.unit: must be {UNITS[kind]}")
    choices = check.get("choices")
    if not isinstance(choices, list) or len(choices) < 2:
        return errors + ["check.choices: need at least two"]
    ids, seen, correct = [], [], []
    for i, choice in enumerate(choices):
        where = f"check.choices[{i}]"
        name = choice.get("id") if isinstance(choice, dict) else None
        numbers = _numbers(choice.get("value")) if isinstance(choice, dict) else None
        if not isinstance(name, str) or not name.strip():
            errors.append(where + ".id: missing or malformed")
            name = None
        elif name in ids:
            errors.append(where + ".id: repeated")
        ids.append(name)
        if numbers is None:
            errors.append(where + ".value: must be a list of finite numbers")
            continue
        if _repeats(numbers):
            errors.append(where + ".value: repeats a number")
        if any(_same(numbers, other) for other in seen):
            errors.append(where + ".value: same as another choice")
        seen.append(numbers)
        result = grade_answer(kind, params, numbers, check.get("unit"))
        if result is None:
            errors.append(where + ".value: cannot be graded")
        elif result:
            correct.append(name)
    if len(correct) != 1:
        errors.append(f"check.choices: {len(correct)} correct options, need exactly one")
    key = check.get("key")
    if not isinstance(key, str) or key not in ids:
        errors.append("check.key: not a choice id")
    elif key not in correct:
        errors.append("check.key: not the correct option")
    return errors


def validate_lesson(lesson):
    """Return every correctness error found, or [] when none is. Never raises on malformed JSON data."""
    if not isinstance(lesson, dict):
        return ["lesson: must be an object"]
    errors = []
    if type(lesson.get("version")) is not int or lesson["version"] != 1:
        errors.append("version: must be 1")
    scene = lesson.get("scene")
    if not isinstance(scene, dict):
        return errors + ["scene: missing or malformed"]
    kind, params = scene.get("kind"), scene.get("params")
    if not isinstance(kind, str) or kind not in UNITS:
        return errors + ["scene.kind: unsupported"]
    unit = "count" if kind == "polynomial" and isinstance(lesson.get("check"), dict) and lesson["check"].get("unit") == "count" else UNITS[kind]
    answer = None
    try:
        answer = _answer(kind, params, unit)
    except ValueError as exc:
        errors.append(f"scene.params: {exc}")
    else:
        if kind == "polynomial" and not params["xMin"] <= 0 <= params["xMax"]:
            errors.append("scene.params: the y-intercept must be visible")
        errors += _check_errors(kind, params, lesson.get("check"))

    transfer = lesson.get("transfer")
    if not isinstance(transfer, dict):
        return errors + ["transfer: missing or malformed"]
    if transfer.get("unit") != unit:
        errors.append(f"transfer.unit: must be {unit}")
    try:
        other = _answer(kind, transfer.get("params"), unit)
    except ValueError as exc:
        return errors + [f"transfer.params: {exc}"]
    if grade_answer(kind, transfer["params"], transfer.get("expected"), unit) is not True:
        errors.append("transfer.expected: does not match its params")
    if answer and _same([float(v) for v in answer], [float(v) for v in other]):
        errors.append("transfer.params: same answer as the check")
    return errors


def verified_marks(expr, lo, hi, marks):
    """Points that really lie on the curve, as [{"x": float, "y": float}] with y recomputed.

    A claimed y must equal the curve's value, or round to it at the decimals shown. The chart's
    height plays no part. Labels are dropped, and being on the curve proves nothing about roots or
    extrema.
    """
    lo, hi = _number(lo), _number(hi)
    if (not isinstance(expr, str) or len(expr) > 48 or not re.fullmatch(r"[0-9a-z+*/^(). -]+", expr.lower())
            or lo is None or hi is None or not -LIMIT <= lo < hi <= LIMIT or not isinstance(marks, (list, tuple))):
        return []
    try:
        f = compile_expression(expr)
    except ValueError:
        return []
    points = []
    for mark in marks:
        numbers = _numbers([mark.get("x"), mark.get("y")]) if isinstance(mark, dict) else None
        if numbers is None:
            continue
        x, claim = numbers
        y = f(x)
        if not lo <= x <= hi or math.isnan(y):
            continue
        if not math.isclose(claim, y, rel_tol=1e-6, abs_tol=1e-6) and not _rounds_to(claim, y):
            continue
        # Drop floating-point noise and negative zero, so sin(pi) reads 0.
        y = 0.0 if abs(y) < 1e-12 else float(f"{y:.12g}")
        if all(point["x"] != x for point in points):
            points.append({"x": x + 0.0, "y": y})
    return points
