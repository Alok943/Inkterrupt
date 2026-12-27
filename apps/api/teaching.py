"""Decide how to teach the next turn. Pure functions, no provider, socket or drawing code.

teaching_hint() returns a short instruction written here, or "" for an ordinary turn.
Learner text, board labels and earlier replies only choose between fixed sentences. They
are never copied out, so they cannot become policy. tutor.py still owns scope, purpose
questions and answer length.
"""
import re
import unicodedata

from .tutor import OFF_SCOPE, asks_purpose

MAX_HINT = 600
MAX_INPUT = 1000

# How the request is phrased, never what it is about. A topic is recognised by what is left over.
SIMPLER = """
simpler|more simply|explain simply|simple words|simple language|simple way|simple terms|easier|easy words|easy way|easy language|
dont understand|didnt understand|do not understand|did not understand|dont get it|didnt get it|not clear|confused|confusing|
simple mein|simple me|simple karke|simple kar do|simple karo|simple tarike|break it down|step by step|too difficult|too hard|very difficult|bahut mushkil|bahut difficult|बहुत मुश्किल|बहुत कठिन|simple bhasha|easy bhasha|aasan|asaan|aasaan|saral|samajh nahi aaya|samajh nahin aaya|samajh nahi aayi|samajh nahi aa raha|
samajh mein nahi aaya|samajh me nahi aaya|nahi samjha|nahi samjhi|nahi samajh aaya|
आसान|सरल|सिंपल में|सिंपल करके|simple करके|सिंपल भाषा|simple में|simple भाषा|easy भाषा|समझ नहीं आया|समझ नहीं आई|समझ नहीं आ रहा|समझ में नहीं आया|नहीं समझा|नहीं समझी|नहीं समझ आया
"""
EXAMPLE = "example|examples|for instance|real life example|udaharan|misaal|उदाहरण|मिसाल|एग्जांपल|एग्ज़ाम्पल"
QUIZ = """
quiz|quiz me|test me|ask me a question|ask me questions|ask me something|check my understanding|give me a question|
puchiye|question puchiye|sawal puchiye|test lijiye|quiz lijiye|mujhse sawal|mujhse sawaal|sawal pucho|sawaal pucho|sawal puchho|sawal poochho|question pucho|question puchho|mera test|test lo|quiz lo|
पूछिए|टेस्ट लीजिए|test लीजिए|quiz लीजिए|मुझसे सवाल|सवाल पूछो|सवाल पूछिए|प्रश्न पूछो|question पूछो|मेरा टेस्ट|टेस्ट लो|test लो|quiz लो|क्विज़|क्विज
"""
SHORTER = """
shorter|short|in short|in one line|one line|briefly|brief|too long|summary|summarise|summarize|chhota|chota|itna lamba|lamba mat|इतना लंबा|लंबा मत|kam shabdon mein|sankshep|
छोटा|छोटा सा|संक्षेप में|संक्षेप|कम शब्दों में|short में|शॉर्ट में|बहुत लंबा
"""
NEXT = """
next|next step|whats next|what next|continue|go on|go ahead|carry on|then what|and then|comes after|after that|iske baad|phir|fir|aage|aage batao|aage kya|phir kya|phir kya hua|uske baad|agla step|
आगे|इसके बाद|फिर|आगे बताओ|आगे क्या|फिर क्या|फिर क्या हुआ|उसके बाद|अगला|अगला step|अगला स्टेप|जारी रखो
"""
AGAIN = "again|repeat|once more|one more time|phir se|fir se|dobara|ek baar aur|फिर से|दोबारा|एक बार और|दुबारा"
SMALL_TALK = "how are you|kaise ho|kaisi ho|kaise hain|kaise ho aap|कैसे हो|कैसी हो|कैसे हैं"
UNSURE = """
dont know|do not know|idk|no idea|no clue|not sure|pata nahi|pata nahin|nahi pata|nahi aata|mujhe nahi pata|
पता नहीं|नहीं पता|नहीं आता|मुझे नहीं पता|मालूम नहीं
"""

# Words that carry no topic of their own.
FILLER = """
a an the is are was were be do does did can could will would please plz sir maam madam mam ji ok okay so and but or of in on to for with by at from as
me my i we us now just one some more little bit also once than way words language terms thing things part topic concept answer question
make real life come comes after say said get got happen happens happened mean ask any another same yes yeah right well sorry step stage line item box board time bit your you
hai hain ho tha thi the ka ki ke ko se mein me par pe ek aur bhi toh to ab phir fir na zara thoda thodi mujhe mujhko hume humein
karo kar karke do dijiye dena de lo sakte sakta sakti kya aap tum bhasha wala wali acha achha accha
haan haa han lekin par magar chalo theek thik badho minute koi mujhse mera meri hua hui hue hoga hota hoti hote gaya gayi raha rahi rahe sawal sawaal pucho puchho puchiye bolo mat itna lamba lijiye mere
है हैं हो था थी थे का की के को से में पर पे एक और भी तो अब फिर ना ज़रा थोड़ा थोड़ी मुझे हमें करो कर करके दो दीजिए देना दे लो सकते सकता सकती
आप तुम भाषा वाला वाली अच्छा सर मैम मैडम जी प्लीज़ प्लीज शब्दों
हाँ हां लेकिन मगर चलो ठीक बढ़ो स्टेप लाइन कोई मुझसे मेरा मेरी हुआ हुई हुए होगा होता होती होते गया गई रहा रही रहे सवाल पूछो पूछिए बोलो मत इतना लंबा लीजिए मेरे कुछ
"""
ASKS = """
why how what which when where who kyu kyun kyon kaise kab kaha kahan kaun kaunsa kitna kitne kya matlab kis kiska kisse
क्यों क्यूं क्यूँ कैसे कब कहां कहाँ कौन कौनसा कितना कितने क्या मतलब किस किसका किससे
"""
POINTS = """
this that it its these those here there
ye yeh yah wo woh is us iska iske iski isko ise isme ismein uska uske uski usko use yaha yahan
ये यह वो वह इस उस इसका इसके इसकी इसको इसे इसमें उसका उसके उसकी उसको उसे यहाँ यहां
"""
TEACHES = """
explain tell teach describe define show give solve discuss about baare bare
compare calculate find prove derive list write draw translate state distinguish differentiate help start learn study
karna likho likhna nikalo
batao bata bataiye bataye samjhao samjha samjhaiye padhao padhna sikhao
बताओ बता बताइए समझाओ समझा समझाइए पढ़ाओ पढ़ना पढ़ते पढ़ें सीखना सिखाओ बारे करना लिखो लिखना निकालो
"""

UNPLAYED = "(Reply interrupted"  # Written by turn_memory.py when no speech was confirmed.


def _words(text):
    """Lower-case words with one spelling per Hindi letter. Vowel signs stay attached."""
    text = unicodedata.normalize("NFD", text).casefold()
    text = re.sub(r"['’‘`\u093c\u200c\u200d]", "", text)
    text = unicodedata.normalize("NFC", text)
    return "".join(c if unicodedata.category(c)[0] in "LMN" else " " for c in text).split()


def _phrases(source):
    return sorted({tuple(_words(p)) for p in source.split("|") if p.strip()})


# Longest across all kinds, so "phir se" is taken before "phir".
REQUESTS = sorted(((name, phrase) for name, source in (
    ("simpler", SIMPLER), ("example", EXAMPLE), ("quiz", QUIZ), ("shorter", SHORTER),
    ("next", NEXT), ("again", AGAIN), ("unsure", UNSURE),
    ("small talk", SMALL_TALK)) for phrase in _phrases(source)), key=lambda row: len(row[1]), reverse=True)
FILLER, ASKS, POINTS, TEACHES = (frozenset(_words(s)) for s in (FILLER, ASKS, POINTS, TEACHES))
EMPTY = FILLER | ASKS | POINTS | TEACHES
# These words also open ordinary questions ("short circuit", "next generation").
# They count only when the learner names no topic. tutor.py limits length either way.
ONLY_ALONE = {"shorter", "next", "again", "unsure", "small talk"}


def _read(question):
    """Return the kinds of request and the words left over as a possible topic."""
    words, found = _words(question), []
    for name, phrase in REQUESTS:
        size = len(phrase)
        for i in range(len(words) - size + 1):
            if tuple(words[i:i + size]) == phrase:
                words[i:i + size] = [""] * size  # Keep a gap so words never join up.
                if name not in found:
                    found.append(name)
    topic = {w for w in words if w and w not in EMPTY}
    if topic:
        found = [name for name in found if name not in ONLY_ALONE]
    return found, topic


def _content(message):
    value = message.get("content") if isinstance(message, dict) else None
    return value if isinstance(value, str) else ""


def _last_reply(messages):
    for message in reversed(messages or ()):
        if isinstance(message, dict) and message.get("role") == "assistant":
            return _content(message).strip()
    return ""


REFERENT = {
    "focus": "the board item they selected",
    "heard": "the part of your last reply that they heard",
    "unheard": "their previous question, because none of your last reply was heard",
    "history": "your last explanation",
    "topic": "the topic they name in this message",
}
KINDS = {
    "flow": " Say how the stage before it leads to it and what it leads to.",
    "compare": " Contrast it with the other side.",
    "math": " Say which operation gave it and why that is allowed.",
    "step": " Say why this step is needed and what it changes.",
    "plot": " Explain what this part of the graph shows and how it follows from the equation.",
    "quiz": (" It is their answer to your quiz question. Say whether it is right and why. If it is wrong, "
             "give one hint and let them try again without revealing the answer."),
}
ACTIONS = {
    "simpler": "Explain {ref} again more simply. Use everyday words and one familiar picture. Use new wording and "
               "slow down at the point that usually confuses learners instead of repeating yourself.",
    "example": "Give one concrete example of {ref}. Work through it and link each part back to the idea.",
    "shorter": "Give only the main idea of {ref} in a sentence or two.",
    "again": "Say {ref} again clearly, in fresh words.",
    "quiz": "Ask exactly one short question about {ref}. Do not reveal the answer. Then stop and wait.",
}
CLARIFY = ("It is not clear what they mean and nothing earlier settles it. Ask one short question about which topic "
           "or part they want. Do not guess a topic.")
HEARD_ONLY = " They did not hear the rest of that reply. Do not refer to it as already said."


def _next(ref):
    if ref == "heard":
        return "Continue from where they stopped you. Teach the next idea only, without restarting." + HEARD_ONLY
    if ref == "unheard":
        return "None of your last reply was heard. Answer their previous question from the start."
    if ref == "focus":
        return "Teach the idea that follows the board item they selected. One step only."
    return "Teach the one idea that naturally follows your last explanation. Do not repeat it. If it was complete, offer one direction."


def teaching_hint(question, history=(), focus=None, interrupted=()):
    """Return a short server-written instruction for this turn, or "" when none is needed."""
    question = question[:MAX_INPUT].strip() if isinstance(question, str) else ""
    # Scope and "why learn this" already have their own rules. A second instruction could conflict.
    if not question or OFF_SCOPE.search(question) or asks_purpose(question):
        return ""
    requests, topic = _read(question)
    if "small talk" in requests:
        return ""
    words = _words(question)
    partial = _last_reply(interrupted)
    heard = "" if partial.startswith(UNPLAYED) else partial
    last = heard if interrupted else _last_reply(history)

    # A few words from the reply they cut off ("larger than what?") point back to it.
    echo = bool(heard and topic and len(words) <= 6 and ASKS & set(words)
                and topic <= set(_words(heard)) - EMPTY)
    if topic and not echo:
        ref = "topic"
    elif isinstance(focus, dict) and focus:
        ref = "focus"
    elif interrupted:
        ref = "heard" if heard else "unheard"
    else:
        ref = "history" if last else None

    waiting = last.rstrip('"”’) ').endswith("?")
    if "unsure" in requests:
        if not waiting:
            return ""
        return ("They do not know the answer to your question. Give one small hint and ask it again more simply. "
                "Do not give the full answer yet.")
    if requests:
        if ref is None:
            return CLARIFY
        if "next" in requests and len(requests) == 1:
            return _next(ref)
        chosen = [ACTIONS[name].format(ref=REFERENT[ref]) for name in requests if name in ACTIONS]
        # A quiz ends the turn, so it always comes last.
        chosen.sort(key=lambda text: text.startswith("Ask exactly"))
        return (" ".join(chosen[-2:]) + (HEARD_ONLY if ref == "heard" else ""))[:MAX_HINT]

    follows = set(words) & (ASKS | POINTS | TEACHES)
    guess = words[:2] == ["is", "it"] or not question.endswith("?") and not follows & (ASKS | TEACHES)
    if waiting and len(words) <= 8 and guess:
        return ("This may answer the question you just asked. If so, say whether it is right and why. If it is wrong, "
                "give one hint and let them try again without the answer. If they only confirm or decline, act on "
                "that. If it names a new topic, teach that instead.")
    if (topic and not echo) or not follows:
        return ""
    if ref == "focus":
        return ("They are asking about the board item they selected. Explain that item directly."
                + KINDS.get(focus.get("kind") if isinstance(focus.get("kind"), str) else "", ""))
    if ref == "heard":
        return ("They are asking about the part of your last reply that they heard. Answer that exact point first, "
                "then finish the idea briefly." + HEARD_ONLY)
    if ref == "unheard":
        return "None of your last reply was heard. Answer their previous question from the start, taking this message into account."
    return "" if ref == "history" else CLARIFY
