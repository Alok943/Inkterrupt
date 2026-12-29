"""Full topic lessons from a private local pack, with optional cached narration.

The browser gets teaching lines and questions. Hints, feedback and reveals stay here
until earned or asked for. Narration is only ever read from files already on disk:
nothing in this module can call a speech provider. Nothing is stored per learner.
"""
import json
import math
import os
import re
from functools import lru_cache
from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from .curated import ROOT, load_lesson

router = APIRouter(prefix="/api/class10/course")
PACK = ROOT / "maths/POL-course.json"
AUDIO = ROOT / "maths/course-narration"
CLIP = re.compile(r"[0-9a-f]{24}\.wav")
ITEMS = ("math", "tiles", "chips", "terms", "rule", "check", "machine", "heights", "graph")
# Narration is written the way it is said. These symbols belong on the board.
UNSPEAKABLE = re.compile(r"[²³⁴×÷√−=<>\[\]]")


def read():
    """Topics 1 and 2 share the first pack, whose recorded sentences are frozen. Later
    topics have one file each, so writing a new one never touches another."""
    topics = json.loads(PACK.read_text(encoding="utf-8-sig"))["topics"]
    for path in sorted(PACK.with_name("course-topics").glob("*.json")):
        topics.append(json.loads(path.read_text(encoding="utf-8-sig")))
    return sorted(topics, key=lambda t: t["n"])


def audio_folder():
    return Path(os.getenv("INKTERRUPT_COURSE_AUDIO") or AUDIO)


def spoken(topic):
    """Every sentence a topic can say, in teaching order. Narration is generated from this."""
    for step in topic["steps"]:
        if step["kind"] == "teach":
            for line in step["lines"]:
                yield line["say"]
        else:
            yield step["say"]
            yield from step["hints"]
            yield from step["wrong"].values()
            if "fallback" in step:
                yield step["fallback"]
            yield step["right"]


def value_at(poly, x):
    total = 0
    for coefficient in poly:
        total = total * x + coefficient
    return total


def check_answer(step):
    """Recompute the key from the numbers in `verify`, independently of the written answer."""
    verify, answer = step.get("verify"), step["answer"]
    if step["type"] == "choice":
        return
    if not verify:
        raise ValueError("A number or multi-select question needs a verify block")
    if "terms" in verify:
        total = {}
        for power, coefficient in verify["terms"]:
            total[power] = total.get(power, 0) + coefficient
        expected = max(p for p, c in total.items() if c) if verify.get("degree") else total.get(verify["coefficient"], 0)
    elif "sum" in verify:
        expected = -verify["sum"][1] / verify["sum"][0]
    elif "product" in verify:
        poly = verify["product"]
        expected = (-1) ** (len(poly) - 1) * poly[-1] / poly[0]
    elif "pairs" in verify:
        expected = verify["pairs"][2] / verify["pairs"][0]
    elif "other" in verify:
        a, b, _ = verify["other"]
        if value_at(verify["other"], verify["known"]):
            raise ValueError("The known zero is not a zero")
        expected = -b / a - verify["known"]
    elif verify.get("zero"):
        a, b = verify["poly"]
        expected = -b / a
    elif "picks" in verify:
        expected = [i for i, x in enumerate(verify["picks"]) if value_at(verify["poly"], x) == 0]
    else:
        expected = value_at(verify["poly"], verify["at"])
    if (answer != expected if isinstance(expected, list) else abs(answer - expected) > 1e-9):
        raise ValueError("Answer disagrees with arithmetic")


def check_items(items):
    for item in items:
        if item["type"] not in ITEMS or not item["id"] or not 0 <= item.get("at", 0) < 1:
            raise ValueError("Unknown or badly timed board item")
        if item["type"] == "graph" and any(abs(value_at(item["poly"], x) - y) > 1e-9 for x, y in item.get("marks", [])):
            raise ValueError("A marked point is not on its curve")


def check_pack(topics):
    """Stop on a lesson that is incomplete, unspeakable or arithmetically wrong."""
    if [t["n"] for t in topics] != list(range(1, len(topics) + 1)):
        raise ValueError("Topics must be numbered in order")
    for topic in topics:
        steps = topic["steps"]
        if not topic["title"] or not topic["goal"] or not topic["source"]:
            raise ValueError("Title, goal and source are required")
        if len({s["id"] for s in steps}) != len(steps) or steps[0]["kind"] != "teach":
            raise ValueError("Step ids must be unique and a topic opens by teaching")
        for step in steps:
            where = f"topic {topic['n']} step {step['id']}"
            if not step["section"]:
                raise ValueError("Missing section in " + where)
            if step["kind"] == "teach":
                if not step["lines"]:
                    raise ValueError("Nothing is taught in " + where)
                for line in step["lines"]:
                    check_items(line["board"])
                continue
            if step["kind"] != "ask" or step["type"] not in ("choice", "number", "pick"):
                raise ValueError("Unknown step in " + where)
            if not step["prompt"] or not 1 <= len(step["hints"]) <= 2 or not step["right"]:
                raise ValueError("A question needs a prompt, hints and an explanation: " + where)
            check_items(step["board"] + step["reveal"])
            check_answer(step)
            if step["type"] != "choice" and "fallback" not in step:
                raise ValueError("A typed or multi-select answer needs fallback feedback: " + where)
            if step["type"] == "choice":
                wrong = {str(i) for i in range(len(step["options"])) if i != step["answer"]}
                if not 0 <= step["answer"] < len(step["options"]) or set(step["wrong"]) != wrong:
                    raise ValueError("Each wrong choice needs its own feedback: " + where)
        for text in spoken(topic):
            if not text.strip() or len(text) > 400 or UNSPEAKABLE.search(text):
                raise ValueError(f"Narration line is empty, too long or uses board symbols: {text[:60]}")


@lru_cache(maxsize=1)
def load():
    try:
        topics = read()
        check_pack(topics)
    except (OSError, ValueError, TypeError, KeyError, ZeroDivisionError):
        raise HTTPException(503, "Lessons unavailable") from None
    return topics


def clips():
    """Sentence to file name, for clips that exist now. Generating audio needs no restart."""
    folder = audio_folder()
    try:
        listed = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))["clips"]
        return {c["text"]: c["file"] for c in listed if CLIP.fullmatch(c["file"]) and (folder / c["file"]).is_file()}
    except (OSError, ValueError, TypeError, KeyError):
        return {}


def line(text, cached, **extra):
    audio = cached.get(text)
    return {"say": text, **({"audio": "/api/class10/course/audio/" + audio} if audio else {}), **extra}


def find(number):
    topic = next((t for t in load() if type(number) is int and t["n"] == number), None)
    if not topic:
        raise HTTPException(404, "Unknown topic")
    return topic


def public_step(step, cached):
    base = {k: step[k] for k in ("id", "section", "kind", "label") if k in step}
    if step["kind"] == "teach":
        return dict(base, lines=[line(x["say"], cached, board=x["board"], clear=x.get("clear", False))
                                 for x in step["lines"]])
    return dict(base, type=step["type"], prompt=step["prompt"], practice=step.get("practice", False),
                options=step.get("options", []), board=step["board"], ask=line(step["say"], cached),
                hints=len(step["hints"]))


@router.get("")
async def contents():
    """What can honestly be linked today."""
    try:
        full = {t["n"]: t["title"] for t in load()}
    except HTTPException:
        full = {}
    try:
        from .sequence import load as chapter
        titles = {t["order"]: t["title"]["en"] for t in chapter()}
    except (HTTPException, OSError, ValueError, TypeError, KeyError):
        titles = {}
    try:
        from .discovery import load as graphs
        graph = [item["title"] for item in graphs()]
    except HTTPException:
        graph = []
    try:
        load_lesson("S10-OPT-01")
        science = True
    except HTTPException:
        science = False
    return {"topics": [{"n": n, "title": full.get(n) or titles[n], "kind": "lesson" if n in full else "board"}
                       for n in sorted(set(titles) | set(full))],
            "graphs": graph, "science": science}


@router.get("/audio/{name}")
async def audio(name: str):
    path = audio_folder() / name
    if not CLIP.fullmatch(name) or not path.is_file():
        raise HTTPException(404, "No narration")
    return FileResponse(path, media_type="audio/wav")


@router.get("/{number}")
async def topic(number: int):
    item, cached = find(number), clips()
    return {**{k: item[k] for k in ("n", "title", "goal", "source")},
            "next": item["n"] + 1 if any(t["n"] == item["n"] + 1 for t in load()) else None,
            "steps": [public_step(s, cached) for s in item["steps"]],
            "narrated": sum(text in cached for text in set(spoken(item))),
            "lines": len(set(spoken(item)))}


def submitted(step, body):
    """The learner's answer as (correct, feedback key)."""
    kind = step["type"]
    if kind == "choice":
        choice = body.get("choice")
        if type(choice) is not int or not 0 <= choice < len(step["options"]):
            raise HTTPException(422, "Unknown choice")
        return choice == step["answer"], str(choice)
    if kind == "pick":
        picks = body.get("picks")
        if (not isinstance(picks, list) or not picks
                or any(type(p) is not int or not 0 <= p < len(step["options"]) for p in picks)):
            raise HTTPException(422, "Choose at least one")
        picks = sorted(set(picks))
        return picks == step["answer"], ",".join(map(str, picks))
    value = body.get("value")
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or abs(value) > 1e6:
        raise HTTPException(422, "Enter a number")
    return abs(value - step["answer"]) < 1e-9, f"{value:g}"


@router.post("/check")
async def check(body: dict):
    steps = find(body.get("topic"))["steps"]
    index, action = body.get("step"), body.get("action", "answer")
    if type(index) is not int or not 0 <= index < len(steps) or steps[index]["kind"] != "ask":
        raise HTTPException(422, "Nothing to check")
    step, cached = steps[index], clips()
    if action == "hint":
        level = body.get("level", 0)
        if type(level) is not int or not 0 <= level < len(step["hints"]):
            raise HTTPException(422, "No further hint")
        return {"line": line(step["hints"][level], cached)}
    if action == "show":
        correct, key = True, ""
    elif action == "answer":
        correct, key = submitted(step, body)
    else:
        raise HTTPException(422, "Unknown action")
    if correct:
        return {"correct": True, "line": line(step["right"], cached), "reveal": step["reveal"]}
    # Every wrong choice has its own feedback. Other answers can fall back to a method reminder.
    return {"correct": False, "line": line(step["wrong"].get(key, step.get("fallback")), cached)}


def describe(item):
    kind = item["type"]
    if kind == "math":
        return item["text"] + (f" ({item['note']})" if item.get("note") else "")
    if kind == "tiles":
        parts = f"area tiles: {item['x2']} square tiles x², {item['x']} strips x, {item['one']} unit squares"
        return parts + (f", {item['crossed']} square tile crossed out" if item.get("crossed") else "")
    if kind == "chips":
        lit = [item["chips"][i] for i in item.get("lit", [])]
        return "terms " + ", ".join(item["chips"]) + (f" with {' and '.join(lit)} highlighted" if lit else "")
    if kind == "terms":
        return "table: " + "; ".join(f"term {t} has coefficient {c} and power {p}" for t, c, p in item["rows"])
    if kind == "graph":
        marks = ", ".join(f"({x:g}, {y:g})" for x, y in item.get("marks", []))
        return f"graph of {item['label']}" + (f" with marked points {marks}" if marks else "")
    if kind == "machine":
        return f"a machine for {item['rule']}: input {item['input']}, output {item['output']}"
    if kind == "heights":
        known = [f"t = {t}: {h} m" for t, h in enumerate(item["values"]) if h is not None]
        return "picture of the ball's height, " + ", ".join(known)
    return (item.get("title", "") + " " + item["text"]).strip()


def visible(step, upto, solved):
    """The board as the learner sees it. A later item with the same id replaces the earlier one."""
    items = {}
    if step["kind"] == "teach":
        for entry in step["lines"][:upto + 1]:
            if entry.get("clear"):
                items = {}
            items.update({i["id"]: i for i in entry["board"]})
    else:
        items = {i["id"]: i for i in step["board"] + (step["reveal"] if solved else [])}
    return items


def context(ref):
    """Server-worded tutor context. Only checked ids are accepted from the client."""
    topic = find(ref.get("topic"))
    index, upto = ref.get("step"), ref.get("line", 0)
    if type(index) is not int or not 0 <= index < len(topic["steps"]) or type(upto) is not int or upto < 0:
        raise HTTPException(422, "Unknown lesson step")
    step = topic["steps"][index]
    solved = ref.get("solved") is True and step["kind"] == "ask"
    items, target = visible(step, upto, solved), ref.get("target")
    if target != "board" and (not isinstance(target, str) or target not in items):
        raise HTTPException(422, "Unknown board selection")
    said = step["lines"][min(upto, len(step["lines"]) - 1)]["say"] if step["kind"] == "teach" else step["prompt"]
    return json.dumps({
        "kind": "polynomials", "topic": topic["title"], "question": topic["goal"], "step": step["section"],
        "selected": "the whole board" if target == "board" else describe(items[target]),
        "board": [describe(i) for i in items.values()], "visible": said,
        "exercise": step["prompt"] if step["kind"] == "ask" and not solved else "",
        "finding": step["right"] if solved else "",
    }, ensure_ascii=False)
