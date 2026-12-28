"""Original worked examples for NCERT Class 10 Mathematics, Chapter 2."""
import json

from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/api/class10/polynomials")


def topic(section, title, idea, board, prompt, options, correct, hint):
    return dict(section=section, title=title, idea=idea, board=board, prompt=prompt,
                options=options, correct=correct, hint=hint)


# Localized fields use English, Hindi, Hinglish order. Only numeric checks are
# used here. The interactive graph keeps its own server-validated practice.
TOPICS = [
    topic("2.1", "Degree and coefficients",
          ["Combine like terms first. The largest remaining exponent gives the degree.",
           "पहले समान पद जोड़ें। फिर सबसे बड़ा बचा घातांक बहुपद की घात है।",
           "Like terms जोड़ो। बचा हुआ सबसे बड़ा exponent ही degree है।"],
          ["p(x) = 3x² + 2x − x² + 5", "p(x) = 2x² + 2x + 5", "a = 2,  b = 2,  c = 5"],
          ["What is the degree of x³ − x³ + 4x − 1?", "x³ − x³ + 4x − 1 की घात क्या है?",
           "x³ − x³ + 4x − 1 की degree क्या है?"], [3, 1, 0], 1, "x³ − x³ = 0"),
    topic("2.1", "What makes a zero?",
          ["A zero is an input that makes the polynomial equal to zero.",
           "जिस मान पर बहुपद का मान शून्य हो, वह उसका शून्यक है।",
           "जिस input पर polynomial का output शून्य हो, वह उसका zero है।"],
          ["p(x) = 2x² + 2x + 5", "p(1) = 2 + 2 + 5 = 9 ≠ 0", "q(x) = x² − 4", "q(2) = 2² − 4 = 0"],
          ["Which other input makes q(x) zero?", "किस दूसरे मान पर q(x) शून्य होगा?",
           "किस दूसरे input पर q(x) zero होगा?"], [0, -4, -2], -2, "(−a)² = a²"),
    topic("2.2", "From an equation to a line",
          ["On the x-axis, y is zero. A nonconstant linear polynomial has exactly one zero.",
           "x-अक्ष पर y शून्य है। रैखिक बहुपद का ठीक एक शून्यक होता है।",
           "x-axis पर y zero है। Linear polynomial का एक ही zero होता है।"],
          ["y = 2x − 6", "0 = 2x − 6", "x = 3   →   (3, 0)"],
          ["Where does y = 3x + 6 meet the x-axis? Give x.", "y = 3x + 6 के लिए x-अक्ष पर x कितना है?",
           "y = 3x + 6 जहाँ x-axis को काटती है, वहाँ x क्या है?"], [2, -2, 6], -2, "3x + 6 = 0"),
    dict(section="2.2", title="Read a parabola", pilot="M10-POL-01"),
    topic("2.2", "Count distinct zeroes",
          ["Count each contact with the x-axis once. A graph can touch it and turn back.",
           "x-अक्ष पर हर अलग मिलन बिंदु एक बार गिनें। वक्र अक्ष को छूकर मुड़ भी सकता है।",
           "x-axis पर हर अलग contact एक बार गिनो। Curve touch करके मुड़ भी सकता है।"],
          ["x² − 4   →   −2, 2", "x²   →   0", "x² + 4 ≥ 4   →   ∅"],
          ["How many distinct real zeroes does (x − 3)² have?", "(x − 3)² के कितने अलग वास्तविक शून्यक हैं?",
           "(x − 3)² के कितने distinct real zeroes हैं?"], [0, 2, 1], 1, "(x − 3)(x − 3) = 0"),
    topic("2.3", "Sum and product",
          ["Expand the factors to see how two zeroes determine the coefficients.",
           "गुणनखंड खोलकर दोनों शून्यकों और गुणांकों का संबंध देखें।",
           "Factors खोलकर zeroes और coefficients का relation देखो।"],
          ["(x − 2)(x − 3) = x² − 5x + 6", "ax² + bx + c,   a ≠ 0", "α + β = −b/a = 5", "αβ = c/a = 6"],
          ["For 2x² − 8x + 6, what is the sum of the zeroes?", "2x² − 8x + 6 के शून्यकों का योग क्या है?",
           "2x² − 8x + 6 के zeroes का sum क्या है?"], [-4, 4, 3], 4, "a = 2,   b = −8"),
    topic("2.3", "Build a polynomial",
          ["Use the sum and product to build one quadratic with the required zeroes.",
           "योग और गुणनफल से दिए गए शून्यकों वाला एक द्विघात बहुपद बनाएँ।",
           "Sum और product से दिए गए zeroes वाला एक quadratic बनाओ।"],
          ["α = −1,   β = 4", "S = 3,   P = −4", "x² − Sx + P = x² − 3x − 4"],
          ["For zeroes 2 and 5, what is b in x² + bx + 10?", "शून्यक 2 और 5 हों तो x² + bx + 10 में b क्या है?",
           "Zeroes 2 और 5 हों तो x² + bx + 10 में b क्या है?"], [7, 10, -7], -7, "b = −(α + β)"),
    topic("2.3", "Three zeroes",
          ["For a cubic, compare the expanded factors with the coefficients. The signs alternate.",
           "त्रिघात बहुपद के गुणनखंड खोलकर गुणांक मिलाएँ। चिह्न बारी-बारी से बदलते हैं।",
           "Cubic के factors खोलकर coefficients मिलाओ। Signs alternate करते हैं।"],
          ["(x − 1)(x − 2)(x − 3)", "= x³ − 6x² + 11x − 6", "ax³ + bx² + cx + d", "α + β + γ = −b/a", "αβ + βγ + γα = c/a", "αβγ = −d/a"],
          ["What is the product of the zeroes of 2x³ − 12x² + 22x − 12?", "2x³ − 12x² + 22x − 12 के शून्यकों का गुणनफल क्या है?",
           "2x³ − 12x² + 22x − 12 के zeroes का product क्या है?"], [6, -6, 11], 6, "a = 2,   d = −12"),
    topic("2.4", "Chapter review",
          ["Connect substitution, the graph and the coefficients in one problem.",
           "एक ही प्रश्न में मान रखकर जाँच, आलेख और गुणांकों को जोड़ें।",
           "एक ही problem में substitution, graph और coefficients को जोड़ो।"],
          ["p(x) = x² − x − 12", "p(4) = 16 − 4 − 12 = 0", "(4, 0)   →   α = 4", "αβ = −12"],
          ["What is the other zero?", "दूसरा शून्यक क्या है?", "दूसरा zero क्या है?"], [3, -4, -3], -3, "4β = −12"),
]


@router.get("")
async def chapter(sequence: int = 1):
    if sequence == 2:
        from .sequence import load, public
        if load():
            return [public(t) for t in load()]
    return [{k: v for k, v in t.items() if k not in ("correct", "hint")} for t in TOPICS]


def get_topic(index):
    if type(index) is not int or not 0 <= index < len(TOPICS) or "pilot" in TOPICS[index]:
        raise HTTPException(422, "Unknown topic")
    return TOPICS[index]


@router.post("/check")
async def check(body: dict):
    if body.get("sequence") == 2:
        from .sequence import resolve, LANG
        _,q = resolve(body)
        lang = body.get("lang","en")
        if lang not in LANG:
            raise HTTPException(422,"Unknown language")
        t = dict(q, hint=q["hint"][lang])
    else:
        t = get_topic(body.get("topic"))
    value = body.get("value")
    if type(value) is not int or value not in t["options"]:
        raise HTTPException(422, "Unknown option")
    if value != t["correct"]:
        return {"correct": False, "hint": t["hint"]}
    return {"correct": True}


# Only the server defines selectable chapter objects. Never relay a client label.
_SUB = ("polyDef varSlot", "subLine", "evalLine zeroVerdict")
_FACTORS = ("quadExpr", "splitPair", "groupedExpr", "factoredExpr rootsResult")
_SUM = ("expandedForm standardForm", "sumFormula", "productFormula")


def selection(ref, scene, stage):
    target = ref.get("target")
    if target is None:
        return {}
    def shown(groups, current=stage):
        return " ".join(groups[:current+1])

    allowed = {
        0: ("originalExpr term-0 term-1 term-2 term-3 likePair" + (" cancelStroke" if stage else "")
            if stage < 2 else "polyExpr leadingTerm degreeBadge coeffA coeffB coeffC"),
        1: shown(_SUB, (0, 2, 1)[stage] if stage < 3 else 2),
        2: "eqStrip xAxis yAxis yIntercept" + (" line" if stage >= 1 else "") + (" xZero" if stage >= 2 else ""),
        4: " ".join(["caseTwo", "caseOne", "caseNone"][:stage+1]),
        5: shown(_SUM),
        6: shown(("givenZeros sumCalc productCalc", "templateSlot", "builtPoly")),
        7: shown((*_SUM[:2], "productFormula cubicTriple"), min(2, stage // 2)),
        8: shown(_SUB, stage * 2) if stage < 2 else shown(_FACTORS),
        "factor": shown(_FACTORS),
    }
    if target not in allowed.get(scene, "").split():
        raise HTTPException(422, "Unknown board selection")
    terms = {"term-0": "3x²", "term-1": "+2x", "term-2": "−x²", "term-3": "+5"}
    return {"selected": target, **({"term": terms[target]} if target in terms else {})}


def context(ref, language):
    if ref.get("sequence") == 2:
        from .sequence import context as step_context
        return step_context(ref, language)
    t = get_topic(ref.get("topic"))
    count = ref.get("lines")
    if type(count) is not int or not 1 <= count <= len(t["board"]):
        raise HTTPException(422, "Unknown step")
    i = ("en", "hi", "hinglish").index(language)
    return json.dumps(dict(kind="polynomials", **selection(ref, ref["topic"], count-1), section=t["section"], topic=t["title"],
                           idea=t["idea"][i], visible=t["board"][:count],
                           exercise=t["prompt"][i] if count == len(t["board"]) else ""), ensure_ascii=False)
