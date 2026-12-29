"""Validated local chapter pack. Only student-facing fields leave the server."""
import json
from functools import lru_cache
from fastapi import HTTPException
from .curated import ROOT

PACK = ROOT / "maths/chapter-02"
LANG = ("en", "hi", "hinglish")


def degree(terms):
    return max(i for i, group in enumerate(terms) if sum(group))


def zero(options, a, b, c):
    result, = [x for x in options if a*x*x + b*x + c == 0]
    return result


def count(a, b, c):
    d = b*b - 4*a*c
    return int(d >= 0) + int(d > 0)


def answers(order, first, second):
    """Independent arithmetic for the two reviewed prompts in each topic."""
    return {
        1: lambda: (degree([[9], [2], [5,-5]]), degree([[7],[-3],[],[2],[1,-1]])),
        2: lambda: (zero(first,1,-1,-6), zero(second,2,7,-4)),
        3: lambda: (zero(first,0,2,-8), zero(second,0,2,6)),
        5: lambda: (count(-1,0,-9), count(-1,6,-9)),
        6: lambda: (len({-4,1}), len(set(range(4)))),
        7: lambda: (max(x for x in range(-20,21) if x*x-9*x+20 == 0), 7/(2*0.5)),
        8: lambda: (-12/3, -15/5),
        9: lambda: (-1*(-5), -2*3),
        10: lambda: (8/2, 24/3),
        11: lambda: (-28/7, (2**2+6)/2),
    }[order]()


def localized(data):
    values = [data[k] for k in LANG]
    if not all(isinstance(x, str) and x.strip() for x in values):
        raise ValueError("Missing translation")
    return values


@lru_cache(maxsize=1)
def load():
    files = sorted(PACK.glob("[0-9]*.json"))
    if not files:
        return []
    topics = [json.loads(f.read_text(encoding="utf-8-sig")) for f in files]
    if [t["order"] for t in topics] != list(range(1,12)):
        raise ValueError("Incomplete chapter")
    for t in topics:
        localized(t["title"])
        if t["order"] == 4:
            continue
        for s in t["steps"]:
            localized(s["speech"])
            if "reason" in s:
                localized(s["reason"])
        a,b = t["diagnostic"],t["transfer"]
        for q,expected in zip((a,b),answers(t["order"],a["options"],b["options"])):
            localized(q["prompt"])
            localized(q["hint"])
            opts = q["options"]
            if (type(q["correct"]) is not int or q["correct"] != expected or
                    not all(type(x) is int for x in opts) or len(set(opts)) != len(opts)
                    or expected not in opts or len(opts) < 2):
                raise ValueError(f"Invalid options or key in topic {t['order']}")
    return topics


def public(t):
    n = t["order"]
    info = dict(title=t["title"]["en"], titles=localized(t["title"]), section=t["section"], sequence=2)
    if n == 4:
        return dict(info, pilot="M10-POL-01")
    steps = t["steps"]
    def card(q):
        return dict(prompt=localized(q["prompt"]), options=q["options"])
    return dict(info, **card(t["diagnostic"]), transfer=card(t["transfer"]),
                board=[localized(s["speech"]) for s in steps],
                notes=[dict(equation=s["equation"],reason=localized(s["reason"])) if "reason" in s else None for s in steps],
                stages=[s.get("boardStage",i) for i,s in enumerate(steps)],
                scene=(t["board"] or {}).get("topicIndex", -1),
                examples=[dict(problem=localized(e["problem"]),
                               steps=[dict(board=s["board"], speech=localized(s["speech"])) for s in e["steps"]])
                          for e in t["workedExamples"]])


def resolve(body):
    n = body.get("topic")
    phase = body.get("phase","diagnostic")
    if type(n) is not int or not 0 <= n < len(load()) or n == 3 or phase not in ("diagnostic","transfer"):
        raise HTTPException(422,"Unknown exercise")
    t = load()[n]
    return t,t[phase]


def context(ref, language):
    t,q = resolve(ref)
    lines = ref.get("lines")
    if type(lines) is not int or not 1 <= lines <= len(t["steps"]):
        raise HTTPException(422,"Unknown step")
    from .polynomials import selection
    scene = "factor" if t["order"] == 7 else (t["board"] or {}).get("topicIndex")
    stage = t["steps"][lines-1].get("boardStage", lines-1)
    current = t["steps"][lines-1]
    return json.dumps(dict(reason=current.get("reason", {}).get(language, ""), equation=current.get("equation",""), kind="polynomials", **selection(ref, scene, stage), section=t["section"], topic=t["title"][language],
                           visible=[s["speech"][language] for s in t["steps"][:lines]],
                           exercise=q["prompt"][language] if lines == len(t["steps"]) else ""), ensure_ascii=False)
