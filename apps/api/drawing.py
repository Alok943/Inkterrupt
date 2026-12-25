"""Authoritative facts for the two-point distance graph."""
from dataclasses import dataclass
import re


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
            hint = "Both points match. Explain in one sentence: बीस और चालीस सेकंड, दोनों समय दूरी चालीस मीटर ही रही क्योंकि साइकिल रुकी थी।"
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
            "Class 9 tutor. Answer the actual question in warm spoken Hinglish, Devanagari Hindi, "
            "under 28 words. Say units in full. No greetings, labels or markdown. "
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
