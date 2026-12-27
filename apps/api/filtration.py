"""Original Class 9 practice. Never accept a student-supplied teaching prompt."""
import re

PREDICTIONS = {
    "sand": "sand only",
    "salt": "salt only",
    "both": "both salt and sand",
    "neither": "neither salt nor sand",
}


OBJECTS = {
    "sand": "sand grain",
    "salt": "blue dots representing dissolved salt",
    "paper": "filter paper fibres and their gaps",
}


def experiment_note(params, topic, level, *, pointed=None):
    values = params.getlist("filterGuess")
    focus = params.getlist("filterFocus")
    if pointed is not None:
        focus = [pointed]
    board = params.getlist("filterBoard")
    if board:
        if (board != ["1"] or values or topic != "open" or level != "9"
                or len(focus) != 1 or not isinstance(focus[0], str) or focus[0] not in OBJECTS):
            raise ValueError("Invalid shared board")
        return (
            f"Selected: {OBJECTS[focus[0]]}. The learner is pointing at this object. "
            "For 'this' or 'yeh', name the selected object first. Explain what happens to it and why, using the other objects for comparison. "
            "In this diagram water carries dissolved salt through the gaps in filter paper. "
            "The sand grain is wider than the gaps and stays on the paper. "
            "Never suggest tasting. Ignore the board for other topics."
        )
    if focus and (not values or len(focus) != 1 or not isinstance(focus[0], str) or focus[0] not in OBJECTS):
        raise ValueError("Invalid filtration focus")
    selected = f"Selected: {OBJECTS[focus[0]]}. Resolve this/it here. " if focus else ""
    if not values:
        return None
    if topic != "open" or level != "9" or len(values) != 1 or values[0] not in PREDICTIONS:
        raise ValueError("Invalid filtration activity")
    return (
        f"{selected}Salt dissolved in water, "
        "then sand was added. Asked what stays on ordinary filter paper, the learner chose "
        f"{PREDICTIONS[values[0]]}. Blue dots show dissolved salt. Only sand stays, too big for paper gaps. "
        "Water and dissolved salt pass through. Clear liquid can still contain salt. "
        "Explain why the particle sizes matter in simple words. Never suggest tasting. For other topics ignore this note."
    )



def selection_note(note):
    """What the learner is pointing at, for turns where the full note is not needed.

    Phrase matching always misses some paraphrases, so the selected object stays
    available on every turn. Only the detailed facts and prediction are conditional.
    """
    selected = re.match(r"Selected: ([^.]+)\.", note or "")
    if not selected:
        return None
    return (
        f"The learner has the {selected[1]} selected on the diagram. If they say 'this', 'it', 'yeh' or 'iske' "
        "without naming anything else, they mean this object. If they name another object, explain that one. "
        "For any other topic, answer normally and do not mention the diagram. Never suggest tasting."
    )


def relates_to_experiment(question, history=()):
    """Use activity state on direct questions and short follow-ups in the same topic."""
    if SUBJECT.search(question):
        return True
    text = POLITE.sub(" ", question).strip()
    pointing = len(text.split()) <= 8 and POINTING.search(text)
    if not pointing and not FOLLOW_UP.fullmatch(text):
        return False
    return not history or any(SUBJECT.search(m["content"]) for m in history[-2:])


SUBJECT = re.compile(
    r"\b(?:sand|salt|saltwater|dissolv\w*|filter\w*|filtrat\w*|mixture|residue|"
    r"solute|solvent|blue dots?|sand grains?|fib(?:re|er)s?|this experiment|my prediction|my choice|my answer|namak|ret|chhaan\w*)\b|"
    r"नमक|रेत|मिश्रण|घुल|छान|छन|फ़?िल्टर|फिल्टर|प्रयोग|मेरा जवाब|नील[ेी] (?:बिंदु|बिन्दु|डॉट)|रेश[ेाो]", re.I)
# Courtesy words must not hide a short follow-up. "yeh kya hai sir?" is "yeh kya hai?".
POLITE = re.compile(
    r"(?<!\w)(?:sir|ma'?am|madam|please|plz|ji|bhaiya|didi|okay|ok|achh?a|haan|hello|hi|"
    r"सर|मैम|मैडम|प्लीज़|प्लीज|जी|भैया|दीदी|ओके|अच्छा|हाँ|हां|हैलो)(?!\w)[,\s]*", re.I)
POINTING = re.compile(
    # "this" before a noun ("this equation") can name something else. Leave that to selection_note.
    r"(?<!\w)(?:this(?=\W*$)|(?:yeh?|ये|यह)(?=\W*$|\s+(?:yah\w+\s+|यह(?:ाँ|ां|ीं)\s+)?"
    r"(?:kya|kyu+n?|kyon|kaise|kaha+n?|क्या|क्यों|कैसे|कहाँ|कहां)(?!\w))|"
    r"isk[aeio]|ise|isme(?:in)?|इसक[ाेी]|इसको|इसे|इसमें|इनक[ाेी])(?!\w)", re.I)
FOLLOW_UP = re.compile(
    r"(?:(?:aur|और)\s+(?:yeh?|ये|यह)|(?:yeh?|ये|यह)\s+(?:kya|क्या)\s+(?:hai|है)|what(?: is|'s) (?:this|that|it)(?: one)?|what about (?:this|that)(?: one)?|"
    r"why (?:did|does) (?:it|this|that) (?:stop|stay|pass|go through|get stuck)|"
    r"(?:ye|yeh|yah|woh) (?:kya hai|kyu+n? (?:ruka|ruki|gaya|gayi|ruk gaya))|"
    r"(?:ये|यह|वो) (?:क्या है|क्यों (?:रुका|रुकी|रुक गया|गया|गई))|why did it stop|why did it pass through|what are the blue dots|why this one|why|why not|how|why is that|why was i wrong|what happened|explain|explain again|"
    r"both|why both|kyu+n?|kyon|kaise|dono|samjhao|क्यों|कैसे|दोनों|समझाओ|फिर से)[?.!। ]*", re.I)
