"""Short-lived server-owned Class 10 practice. No transcripts or stored model grades."""
from collections import Counter
from dataclasses import dataclass
from pathlib import Path
from time import monotonic
import json
import secrets

from fastapi import APIRouter, HTTPException, Response

from .lesson_checks import grade_answer, validate_lesson

router = APIRouter(prefix="/api/class10")
ROOT = Path(__file__).resolve().parents[2] / "content/class10"
PILOTS = {
    "S10-OPT-01": ("science", "mirror", {"surface", "normal", "incident", "reflected", "angle"}),
    "M10-POL-01": ("maths", "polynomial", {"curve", "xAxis", "yAxis", "leftRoot", "rightRoot", "intercept"}),
}
PILOTS["M10-POL-02"] = PILOTS["M10-POL-01"]


def load_lesson(code):
    if code not in PILOTS:
        raise HTTPException(404, "Unknown lesson")
    subject, kind, targets = PILOTS[code]
    try:
        lesson = json.loads((ROOT / subject / (code + ".json")).read_text(encoding="utf-8-sig"))
        if (validate_lesson(lesson) or lesson["id"] != code or lesson["subject"] != subject
                or lesson["scene"]["kind"] != kind or not 3 <= len(lesson["steps"]) <= 4
                or any(s["target"] not in targets for s in lesson["steps"])):
            raise ValueError()
        texts = [s["speech"] for s in lesson["steps"]] + [
            lesson["check"]["prompt"], lesson["check"]["hint"], lesson["transfer"]["prompt"]]
        if not all(isinstance(t[k], str) and t[k].strip() for t in texts for k in ("en", "hi", "hinglish")):
            raise ValueError()
        return lesson
    except (OSError, ValueError, TypeError, KeyError):
        raise HTTPException(503, "Lesson unavailable pending review") from None


@router.get("/available")
async def available():
    installed = []
    for code in PILOTS:
        try:
            load_lesson(code)
        except HTTPException:
            continue
        installed.append(code)
    return installed


@dataclass
class Practice:
    lesson: dict
    expires: float
    stage: str = "check"
    attempts: int = 0
    helped: bool = False
    first_independent: bool = False
    check_help: bool = False


# Process-local totals only. Keep check help separate from help on the new problem.
outcomes = Counter()


def pilot_summary(code, check_help, total_cost=None):
    """Use a reconciled cost for the same cohort and time window, if available."""
    counts = {metric: outcomes[code, check_help, metric]
              for metric in ("started_transfer", "completed", "first_independent")}
    successes = counts["first_independent"]
    counts["cost_per_success"] = total_cost / successes if successes and total_cost is not None else None
    return counts


sessions: dict[str, Practice] = {}


def current(token):
    session = sessions.get(token) if isinstance(token, str) else None
    if not session or session.expires <= monotonic():
        raise HTTPException(410, "Lesson expired. Restart the lesson.")
    return session


@router.post("/{code}/start")
async def start(code: str, response: Response):
    lesson = load_lesson(code)
    now = monotonic()
    for key in [k for k, s in sessions.items() if s.expires <= now]:
        sessions.pop(key, None)
    if len(sessions) >= 1024:
        raise HTTPException(503, "Practice is busy. Try later.")
    token = secrets.token_urlsafe(24)
    sessions[token] = Practice(lesson, now + 3600)
    response.headers["Cache-Control"] = "no-store"
    check = lesson["check"]
    return {"session": token, "id": code, "scene": {k: lesson["scene"][k] for k in ("kind", "params")},
            "steps": [{k: step[k] for k in ("id", "target", "speech", "reason") if k in step} for step in lesson["steps"]],
            "check": {"prompt": check["prompt"], "unit": check["unit"],
                      "choices": [{"id": c["id"], "value": c["value"]} for c in check["choices"]]}}


@router.post("/grade")
async def submit(payload: dict):
    state = current(payload.get("session"))
    stage = state.stage
    if stage == "done" or payload.get("stage") != stage:
        raise HTTPException(409, "That question has already closed.")
    lesson = state.lesson
    if "choice" in payload:
        if stage != "check" or "values" in payload:
            raise HTTPException(422, "Choose one answer method.")
        values = next((c["value"] for c in lesson["check"]["choices"] if c["id"] == payload["choice"]), None)
    else:
        values = payload.get("values")
    params = lesson["scene" if stage == "check" else "transfer"]["params"]
    result = grade_answer(lesson["scene"]["kind"], params, values, lesson["check"]["unit"])
    if result is None:
        raise HTTPException(422, "Enter a clear numeric answer.")
    state.attempts += 1
    if not result:
        hint = lesson["check"]["hint"]
        if stage == "transfer" and lesson["scene"]["kind"] == "mirror":
            hint = {"en": "Use the new angle with the mirror. How much of a right angle remains?",
                    "hi": "दर्पण के साथ दिए नए कोण को देखें। समकोण में कितना बचता है?",
                    "hinglish": "Mirror के साथ नया angle देखो। Right angle में कितना बचता है?"}
        return {"correct": False, "hint": hint}
    if stage == "check":
        state.check_help = state.helped
        outcomes[lesson["id"], state.check_help, "started_transfer"] += 1
        state.stage, state.attempts, state.helped = "transfer", 0, False
        return {"correct": True, "transfer": {k: lesson["transfer"][k] for k in ("params", "prompt")}}
    state.stage = "done"
    state.first_independent = state.attempts == 1 and not state.helped
    outcomes[lesson["id"], state.check_help, "completed"] += 1
    if state.first_independent:
        outcomes[lesson["id"], state.check_help, "first_independent"] += 1
    return {"correct": True, "independent": state.first_independent, "reason": lesson["transfer"]["reason"]}


def lesson_context(ref, language):
    """Resolve only known scene targets and visible lesson steps. Never supply answer keys."""
    if not isinstance(ref, dict):
        return ""
    if ref.get("chapter") == "polynomials":
        from .polynomials import context
        return context(ref, language)
    if ref.get("chapter") == "course":
        from .course import context as course_context
        return course_context(ref)
    if ref.get("chapter") == "discovery":
        from .discovery import context as discovery_context
        return discovery_context(ref)
    state = current(ref.get("session"))
    lesson = state.lesson
    target, step = ref.get("target"), ref.get("step")
    if (not isinstance(target, str) or target not in PILOTS[lesson["id"]][2] or
            type(step) is not int or not 0 <= step < len(lesson["steps"])):
        raise ValueError("Invalid lesson target")
    state.helped = True
    stage = "check" if state.stage == "check" else "transfer"
    params = lesson["scene" if stage == "check" else "transfer"]["params"]
    info = {"teaching": stage == "check" and not state.attempts and ref.get("teaching") is True,
            "kind": lesson["scene"]["kind"], "params": params, "selected": target,
            "visible": lesson["steps"][step]["speech"][language] if stage == "check"
            else lesson["transfer"]["prompt"][language], "attempts": state.attempts}
    if info["teaching"] and "reason" in lesson["steps"][step]:
        info["reason"] = lesson["steps"][step]["reason"][language]
    return json.dumps(info, ensure_ascii=False)
