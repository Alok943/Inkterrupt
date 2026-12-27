"""Motion lesson pack. The server owns facts, checkpoint answers and graph interpretation."""
from dataclasses import dataclass
import re

SUBJECT = "Science · Motion"
LEVEL = "9"
SEGMENTS = {f"graph.segment.{i}": name for i, name in enumerate(("OA", "AB", "BC"))}
STEPS = ("reading-graphs", "distance", "at-rest", "practice")


@dataclass(frozen=True)
class Drawing:
    at20: int
    at40: int
    first: tuple[int, int]

    def focus(self, question):
        if re.search(r"first (?:point|segment|interval)|पहल[ाेी] (?:बिंदु|पॉइंट|point|लाइन|line)|पहले बीस|पहले 20|0\s*[-–]\s*20", question, re.I):
            return "first"
        if re.search(r"second (?:point|segment|interval)|दूसर[ाेी] (?:बिंदु|पॉइंट|point|लाइन|line)|20\s*[-–]\s*40", question, re.I):
            return "second"
        return "first" if self.at20 != 40 else "second"

    def prompt(self, question):
        a, b = self.at20, self.at40
        trend = "falls" if b < a else "rises" if b > a else "stays level"
        if self.focus(question) == "first":
            hint = ("First point matches. Explain the steady ride." if a == 40 else
                    "Compare the first height with the story's 40 metres. Ask the student to adjust it.")
        elif a != 40:
            hint = "Explain the wait, then ask them to check the first height."
        elif b == 40:
            hint = "Both points match. Explain why the height stays the same. बीस और चालीस सेकंड, दोनों समय दूरी चालीस मीटर ही रही क्योंकि साइकिल रुकी थी।"
        elif b < 40:
            hint = "Distinguish speed dropping to zero from total distance already travelled."
        else:
            hint = "Ask how much extra distance stationary wheels add as time passes."
        advice = (" The graph is correct. Confirm it without asking for changes." if a == b == 40 else
                  " Invite one correction without dictating both points.")
        previous = "" if (a, b) == self.first else (
            f" Earlier submission at the same times: {self.first[0]} m then {self.first[1]} m."
        )
        return (
            "Say units in full. "
            "Story: a girl cycles 40 metres steadily from 0 to 20 seconds then waits through 40 seconds. "
            f"Student's submitted total distance graph: 0 m at 0 s, {a} m at 20 s, {b} m at 40 s. "
            f"Their second line {trend}. The sketch is their answer, not the actual motion."
            + previous + " For questions about the drawing, refer to the current points. " + hint +
            " Do not guess their intent." + advice
        )


def drawing_step(params):
    if "plot" not in params and "original" not in params:
        return None
    if any(k in params for k in ("at", "prediction", "answer", "step")):
        raise ValueError
    def pair(name):
        values = params.getlist(name)
        if len(values) != 1 or not re.fullmatch(r"(?:0|[2468]0),(?:0|[2468]0)", values[0]):
            raise ValueError
        a, b = values[0].split(",")
        return int(a), int(b)
    return Drawing(*pair("plot"), pair("original"))


def guided_step(params):
    times = params.getlist("at")
    guesses = params.getlist("prediction")
    answers = params.getlist("answer")
    if not times and not guesses and not answers:
        return None
    if len(times) != 1 or not re.fullmatch(r"[0-9]{1,3}", times[0]) or len(guesses) > 1:
        raise ValueError
    t = int(times[0]) / 10
    guess = guesses[0] if guesses else None
    if t > 40 or (guesses and (t < 20 or guess not in ("Rises", "Falls", "Stays flat"))) or (t > 20 and not guesses):
        raise ValueError
    if answers and (t != 40 or len(answers) != 1 or answers[0] not in ("0", "3", "12")):
        raise ValueError
    return t, guess, int(answers[0]) if answers else None


def facts(step, selected, question):
    if isinstance(step, Drawing):
        return step.prompt(question)
    if isinstance(step, tuple):
        t, guess, choice = step
        task = "Do not predict what happens next."
        if t == 20 and not guess:
            task = "The cyclist will wait 20 seconds. Ask about wheel motion. Do not reveal the line direction or speed."
        elif guess:
            slope = {"Falls": "negative", "Rises": "positive", "Stays flat": "zero"}[guess]
            task = (
                f"Predicted graph slope (hypothesis only): {slope}. "
                "Actual: साइकिल बीस सेकंड पर लाल बत्ती के कारण रुकी। अतिरिक्त दूरी शून्य है, कुल दूरी साठ मीटर है।"
            )
            if t == 40:
                task += (
                    " Second cyclist: 90 to 120 metres in 10 seconds. "
                    "If which cyclist is genuinely ambiguous, ask first or second. "
                )
                if choice is None:
                    task += "Hint without giving the speed or final calculation."
                else:
                    feedback = {
                        0: "Only the first cyclist stopped. The second travelled another 30 metres.",
                        3: "Correct. Explain why using the change in distance works.",
                        12: "120 is the final reading. Subtract the initial 90 before dividing.",
                    }
                    task += (
                        f"Student chose {choice} m/s for the second cyclist. {feedback[choice]} "
                        "Feedback already visible: 30 metres in 10 seconds gives 3 m/s."
                    )
        return (
            f"First cyclist: clock {t:g} s, cumulative distance {min(t*3, 60):g} m, starting at zero. " + task
        )
    return (
        "The vertical axis is cumulative distance travelled, not position. "
        "Distance-time graph (seconds, metres): O(0,0), A(20,60), B(40,60), C(60,120). "
        "OA and BC both have speed 3 metres per second. AB is horizontal (समतल), never call it just straight or सीधी. During AB distance stays "
        "60 metres for 20 seconds, so speed is zero. During AB the additional distance is zero. Explicitly distinguish total from additional distance. "
        "For practice ask for a calculation without giving the result. "
        "If the reference is ambiguous ask which segment. "
        f"Step: {step}. Selected segment: {SEGMENTS.get(selected, 'none')}."
    )


# Positive references to the current exercise, not a catalogue of unrelated subjects.
BOARD = re.compile(
    r"\b((?-i:OA|AB|BC)|cyclists?|bicycle|cycle ride|ride|wheels?|prediction|sketch|drawing|"
    r"first point|second point|my (?:line|graph|point|answer|plot)|my second point|this (?:graph|line|exercise)|"
    r"distance.time|a to b|red light|this segment|[24]0\s*(?:s|sec|seconds?))\b|"
    r"साइकिल|साइकल|पहिय|पहिए|सवारी|लाल बत्ती|(?:मेरा|इस|यह|ये) ग्राफ|दूरी.{0,18}(?:बढ़|बढ|घट|स्थिर)|"
    r"(?:मेरी|मेरा|मैंने|दूसर[ीा]|पहल[ीा]|इस|ये|यह|मेरा).{0,20}(?:point|line|answer|graph|लाइन|बिंदु|जवाब|उत्तर|पॉइंट)|"
    r"(?:यहाँ|यहां|yahaan|yahan|here).{0,20}(?:distance|speed|line|graph|दूरी)|\bwhy (?:is|does) (?:the )?distance\b|(?:[24]0|बीस|चालीस)\s*सेकंड|"
    r"\b(?:distance|line|graph)\b.{0,30}(?:flat|horizontal|बढ़|बढ|रुक|घट|नीचे|ऊपर|स्थिर)", re.I)
EXERCISE = re.compile(r"\b(?:speed|slope|metres?|meters?|m/s|km/h|exercise|distance)\b|चाल|रफ़्तार|स्पीड|ढलान|मीटर|दूरी", re.I)
VAGUE = re.compile(
    r"(?:\W|why|how|what|is|it|the|then|so|and|yes|no|please|again|tell|me|just|give|"
    r"correct|right|wrong|this|that|answer|result|solution|value|hint|explain|more|now|"
    r"तो|और|बस|फिर|इसका|उसका|सही|गलत|क्या|है|जवाब|उत्तर|बताओ|क्यों|कैसे|समझाओ|"
    r"kya|hai|toh?|kyu|batao|jawab|तीन|शून्य|three|zero|[0-9३०])+", re.I)


# These cues also occur in other subjects. Alone they do not prove a board question.
# BOARD stays broad because protect_answer uses it, where a false match only hides a spoiler.
WEAK = re.compile(
    r"\bwheels?\b|पहिय\w*|पहिए|\b[24]0\s*(?:s|sec|seconds?)\b|(?:[24]0|बीस|चालीस)\s*सेकंड|"
    r"\bwhy (?:is|does) (?:the )?distance\b", re.I)
MOVING = re.compile(r"\b(?:stop\w*|turn\w*|spin\w*|rotat\w*|mov\w+|still|wait\w*|ruk\w*|ghoom\w*|chal\w*)\b|रुक|रुके|घूम|चल", re.I)
OTHER_WHEEL = re.compile(r"potter|steering|ferris|water ?wheel|invent|कुम्हार|आविष्कार|खोज", re.I)
PLAIN = re.compile(
    r"(?:\W|\d|what|happens?|happened|why|how|is|was|does|did|do|it|she|he|her|the|at|after|before|between|from|to|till|"
    r"until|in|for|and|then|there|here|now|about|tell|me|explain|sir|please|same|zero|still|"
    r"kya|kyu+n?|kyon|kaise|hai|tha|hua|hota|par|pe|ke|ki|ka|baad|mein|se|tak|sir|batao|"
    r"क्या|क्यों|कैसे|है|था|थी|हुआ|होता|होती|होगा|पर|पे|के|की|का|बाद|में|से|तक|और|सर|बताओ|वहाँ|यहाँ)+", re.I)


def _about_board(text):
    rest = WEAK.sub(" ", text)
    if rest == text or BOARD.search(rest):
        return bool(BOARD.search(text))
    if re.search(r"\bwheel|पहिय|पहिए", text, re.I):
        return bool(MOVING.search(text)) and not OTHER_WHEEL.search(text)
    if re.search(r"\bwhy (?:is|does) (?:the )?distance\b", text, re.I):
        return not re.search(r"\bdistance\s+(?:between|from|to|of)\b", text, re.I)
    return bool(EXERCISE.search(rest) or MOVING.search(rest) or PLAIN.fullmatch(rest))


def board_question(question, history=()):
    text = question.strip()
    if not text or _about_board(text) or re.search(r"\b(?:segment|from)\s+(?:oa|ab|bc)\b", text, re.I):
        return True
    if VAGUE.fullmatch(text):
        return any(_about_board(m["content"]) for m in history[-2:])
    return bool(re.search(r"\b(?:graph|line|plot|point|interval|segment)\b", text, re.I)
                and EXERCISE.search(text))


def unanswered(step):
    return isinstance(step, tuple) and (
        (step[0] == 20 and not step[1]) or (step[0] == 40 and step[2] is None)
    )


THREE = r"(?<![\w.])(?:[3३](?:[.]0+)?|three|तीन|teen)(?!\d|\.\d)"
ZERO = r"(?<![\w.])(?:[0०](?:[.]0+)?|zero|शून्य|जीरो|ज़ीरो)(?!\d|\.\d)"
UNIT = (r"\s*(?:m\s*/\s*s(?:ec)?\b|m\s*s[-⁻]?[1¹]|"
        r"(?:met(?:er|re)s?|मीटर|m)\s*(?:per|प्रति|पर|/)\s*(?:seconds?|sec|सेक(?:ंड|ण्ड)|सेकेंड|s\b))")
FLAT = r"horizontal|flat|level line|सपाट|समतल|क्षैतिज|एक ही ऊँचाई|स्थिर|नहीं बढ़|नहीं बदले|stays? (?:the )?same|constant"
SPEED = r"(?:speed|velocity|चाल|स्पीड|गति)\s*(?:is|equals|=|है|होगी|will be)?\s*"


def protect_answer(step, text, question="", history=()):
    if not unanswered(step):
        return text
    prediction = step[0] == 20
    value = ZERO if prediction else THREE
    bare = f"{value}|{FLAT}" if prediction else value
    if prediction:
        explicit = (rf"(?:line|graph|रेखा|ग्राफ|distance|दूरी).{{0,24}}(?:{FLAT})|"
                    rf"(?:{FLAT})\s*(?:line|graph|रेखा|ग्राफ)|"
                    r"(?:60|साठ|sixty)\s*(?:मीटर|metres?|meters?|m)\s*(?:ही|पर|रहे|unchanged)")
        hint = "पहियों पर ध्यान दो। जब वे रुकते हैं, तो क्या साइकिल और दूरी तय करती है?"
    else:
        explicit = r"(?:30|तीस)\s*(?:[/÷]|divided by|बटा)\s*(?:10|दस)"
        hint = "दूसरी साइकिल की शुरुआती reading को अंतिम reading से घटाओ। अब इस दूरी को समय से कैसे जोड़ोगे?"
    if re.search(rf"{value}{UNIT}|{SPEED}{value}(?!\w)|{explicit}", text, re.I):
        return hint
    if not re.search(rf"(?:{bare})(?!\w)", text, re.I):
        return text
    context = [question, text, *(m["content"] for m in history[-2:])]
    if any(BOARD.search(s) for s in context):
        return hint
    # An isolated speed question can refer to the exercise. "Speed" in an
    # explanation of a different subject (e.g. inertia) is insufficient.
    if EXERCISE.search(question) or any(EXERCISE.search(s) for s in context[2:]):
        return hint
    # A clear question can have a one-word answer. Ambiguous requests fail closed.
    if not question.strip() or VAGUE.fullmatch(question.strip()) or re.fullmatch(
        r"(?:how many|which one|what about (?:it|this)|what do I put|give me the answer|कितने|कितना|कितनी|बताओ ना|फाइनल जवाब)[\s?।!]*", question.strip(), re.I
    ):
        return hint
    return text
