"""Interactive lessons from a private local pack.

The browser receives only what the learner may see now. Answers, hints, feedback and
reveals stay here until they are earned or asked for. Nothing is stored per learner.
"""
import json
import math
from functools import lru_cache

from fastapi import APIRouter, HTTPException

from .curated import ROOT

router = APIRouter(prefix="/api/class10/discovery")
PACK = ROOT / "maths/POL-lessons.json"
PUBLIC = ("id", "kind", "fresh", "title", "body", "scene", "cards", "choices", "slider", "beats", "duration")
AXES = {
    "xAxis": "The x-axis. Every point on it has height y = 0.",
    "yAxis": "The y-axis. Every point on it has input x = 0.",
}


def number(value):
    """A finite float, or None. Booleans and strings are never coerced."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    return float(value) if math.isfinite(value) and abs(value) <= 1000 else None


def height(curve, x):
    return curve["a"] * (x - curve["h"]) ** 2 + curve["k"]


def roots(curve):
    """Distinct real zeros, computed from the curve and never read from the answer key."""
    square = -curve["k"] / curve["a"]
    if square < 0:
        return []
    return sorted({curve["h"] - math.sqrt(square), curve["h"] + math.sqrt(square)})


def check_pack(lessons):
    """Stop on a key that disagrees with arithmetic or on a point off its curve."""
    for lesson in lessons:
        for step in lesson["steps"]:
            kind = step["kind"]
            if kind not in ("predict", "watch", "zeros", "number", "choice"):
                raise ValueError("Unknown step kind")
            for scene in (step["scene"], step.get("reveal", {}).get("scene")):
                if scene and scene.get("curve"):
                    if any(height(scene["curve"], p["x"]) != p["y"] for p in scene.get("points", [])):
                        raise ValueError(f"Point off the curve in {lesson['id']} {step['id']}")
            if kind == "predict" and len(step["responses"]) != len(step["choices"]):
                raise ValueError("Each prediction needs a response")
            if kind == "choice" and not 0 <= step["answer"] < len(step["choices"]) == len(step["feedback"]):
                raise ValueError("Invalid choice step")
            if kind in ("zeros", "number"):
                mode = step.get("slider", {}).get("mode")
                curve = step["reveal"]["scene"]["curve"]
                if mode == "fold":
                    expected = [curve["h"]]
                elif mode == "lift":
                    expected = [curve["k"]]
                    if len(roots(curve)) != 1:
                        raise ValueError("A touching curve needs exactly one zero")
                else:
                    if step.get("slider") and step["slider"]["f"] != curve:
                        raise ValueError("The slider must follow the lesson rule")
                    expected = [x for x in roots(curve) if x not in step.get("given", [])]
                if sorted(step["answer"]) != sorted(expected):
                    raise ValueError(f"Answer key disagrees in {lesson['id']} {step['id']}")


@lru_cache(maxsize=1)
def load():
    try:
        lessons = json.loads(PACK.read_text(encoding="utf-8-sig"))["lessons"]
        check_pack(lessons)
    except (OSError, ValueError, TypeError, KeyError, ZeroDivisionError):
        raise HTTPException(503, "Lessons unavailable") from None
    return lessons


def find(lesson_id, index):
    lesson = next((item for item in load() if item["id"] == lesson_id), None)
    if not lesson or type(index) is not int or not 0 <= index < len(lesson["steps"]):
        raise HTTPException(422, "Unknown lesson step")
    return lesson, lesson["steps"][index]


@router.get("")
async def lessons():
    return [{"id": item["id"], "title": item["title"], "opener": item["opener"],
             "steps": [{**{k: step[k] for k in PUBLIC if k in step}, "hints": len(step.get("hints", []))}
                       for step in item["steps"]]} for item in load()]


def claims(value):
    """One to four distinct numbers, sorted, or a 422."""
    if not isinstance(value, list) or not 1 <= len(value) <= 4:
        raise HTTPException(422, "Enter one to four numbers")
    numbers = [number(x) for x in value]
    if None in numbers:
        raise HTTPException(422, "Enter numbers only")
    return sorted(set(numbers))


def solved(step, message):
    return {"correct": True, "message": message, **({"reveal": step["reveal"]} if "reveal" in step else {})}


@router.post("/check")
async def check(body: dict):
    _, step = find(body.get("lesson"), body.get("step"))
    kind, action = step["kind"], body.get("action", "answer")
    if kind == "watch" or action not in ("answer", "hint", "show"):
        raise HTTPException(422, "Nothing to check")
    if action == "hint":
        level, hints = body.get("level", 0), step.get("hints", [])
        if type(level) is not int or not 0 <= level < len(hints):
            raise HTTPException(422, "No further hint")
        return {"message": hints[level]}
    if action == "show":
        if kind == "predict":
            raise HTTPException(422, "A prediction has no answer to show")
        return solved(step, step["reveal"]["note"])
    if kind in ("predict", "choice"):
        choice = body.get("choice")
        if type(choice) is not int or not 0 <= choice < len(step["choices"]):
            raise HTTPException(422, "Unknown choice")
        if kind == "predict":
            return solved(step, step["responses"][choice])
        if choice != step["answer"]:
            return {"correct": False, "message": step["feedback"][choice]}
        return solved(step, step["reveal"]["note"])
    given = set(step.get("given", []))
    values = claims(body.get("values"))
    offered = [x for x in values if x not in given] or values
    if offered == sorted(step["answer"]):
        return solved(step, step["reveal"]["note"])
    key = ",".join(f"{x:g}" for x in values)
    return {"correct": False, "message": step["feedback"].get(key, step["fallback"])}


def shown(value):
    return f"{value:g}".replace("-", "−")


def context(ref):
    """Server-worded tutor context. Client text is never relayed, only checked ids and numbers."""
    lesson, step = find(ref.get("lesson"), ref.get("step"))
    finished = ref.get("solved") is True and "reveal" in step
    view = step["reveal"] if finished else step
    scene, cards, target = view["scene"], view["cards"], ref.get("target")
    curve, points = scene.get("curve"), scene.get("points", [])
    value = None
    if "slider" in step and not finished and ref.get("value") is not None:
        value = number(ref.get("value"))
        if value is None or not step["slider"]["min"] <= value <= step["slider"]["max"]:
            raise HTTPException(422, "Unknown board value")
    if step["kind"] == "watch":
        # The demonstration adds its points over time. Only its own ids are accepted.
        points = [p for beat in step["beats"] for p in beat.get("points", [])]
    mode = step.get("slider", {}).get("mode")
    if mode == "lift" and value is not None:
        points = [{"x": 0, "y": value}]
    names = dict(AXES, board="", rule="The rule " + scene["rule"] + ".")
    for i, card in enumerate(cards):
        names[f"card{i}"] = f"Card {card['label']}: {card['value']}."
    for i, point in enumerate(points):
        names[f"point{i}"] = f"The point ({shown(point['x'])}, {shown(point['y'])})."
    if curve or mode == "lift":
        names["curve"] = "The curve " + scene["rule"] + "."
    experiment = ""
    if value is not None:
        if mode == "input":
            y = height(step["reveal"]["scene"]["curve"], value)
            experiment = f"The slider input is x = {shown(value)}, giving height {shown(y)}."
            names["dot"] = experiment
        elif mode == "fold":
            experiment = f"The dashed line is at x = {shown(value)}."
            names["fold"] = experiment
        else:
            experiment = f"The slider constant is c = {shown(value)}."
    if target == "move" and step["kind"] == "watch":
        names["move"] = "The moving dot that is rising with the lift."
    if finished and "fold" in scene:
        names["fold"] = f"The mirror line x = {shown(scene['fold'])}."
    if not isinstance(target, str) or target not in names:
        raise HTTPException(422, "Unknown board selection")
    return json.dumps({
        "kind": "polynomials", "topic": lesson["title"], "question": lesson["opener"], "step": step["title"],
        "selected": names[target], "rule": scene["rule"], "visible": step["body"],
        "cards": [f"{c['label']}: {c['value']}" for c in cards], "experiment": experiment,
        "exercise": "" if finished or step["kind"] == "watch" else step["body"],
        "finding": view["note"] if finished else "",
    }, ensure_ascii=False)
