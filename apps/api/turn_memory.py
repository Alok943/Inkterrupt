"""Short-term memory of heard exchanges. Create one per voice socket.

Completed exchanges and interrupted ones are kept apart. An interrupted reply is
remembered only as far as its audio reliably played, and only until the learner
hears a complete reply or changes the selection. It never becomes a completed exchange.
"""
from collections import deque
import re

MAX_QUESTION = 500
MAX_REPLY = 2000
MAX_PAIRS = 4
MAX_TOTAL = 4000  # Whole older exchanges are evicted first. The latest always stays.
MAX_INTERRUPTED = 2

# The voice stream has no word offsets, so the heard part is an estimate that aims low.
# The 14 prepared Hinglish clips run at 11.3 to 17.3 characters per second.
SLOW_CHARS_PER_SECOND = 9
SAFE_SHARE = 0.9
# Digits take far longer to say than to write ("40" is "चालीस").
DIGIT_WEIGHT = 6
UNHEARD = "(Reply interrupted. None of it was confirmed as heard.)"


def _weight(text):
    return len(text) + (DIGIT_WEIGHT - 1) * sum(c.isdigit() for c in text)


def _heard_part(text, budget):
    """Longest run of whole words that fits the budget."""
    end = 0
    for word in re.finditer(r"\S+", text):
        if _weight(text[:word.end()]) > budget:
            break
        end = word.end()
    return text[:end]


class TurnMemory:
    def __init__(self):
        self._latest = 0  # Highest turn begun. Survives clear() so late events stay stale.
        self._pairs = deque(maxlen=MAX_PAIRS)
        self._interrupted = deque(maxlen=MAX_INTERRUPTED)
        self._discard()

    def begin(self, turn: int, question: str) -> None:
        """Start a pending exchange. Any earlier unfinished one is forgotten."""
        if turn <= self._latest:
            return
        self._discard()
        self._latest = self._turn = turn
        self._question = question.strip()[:MAX_QUESTION]

    def append(self, turn: int, text: str) -> None:
        """Add a caption chunk to the pending reply, up to the cap."""
        if turn != self._turn:
            return
        if not self._reply:
            text = text.lstrip()  # Leading blanks are trimmed anyway. Do not spend the cap on them.
        self._weight += _weight(text)
        self._reply += text[:MAX_REPLY - len(self._reply)]

    def voiced(self, turn: int, ms: float) -> None:
        """Count audio sent to the learner's browser. This does not mean it played."""
        if turn == self._turn:
            self._sent_ms += ms

    def finished(self, turn: int) -> None:
        """All audio for this reply was sent, so its full length is known."""
        if turn == self._turn:
            self._all_sent = True

    def heard(self, turn: int, ms: int) -> None:
        """Browser report of audio played before an interruption. Never above what was sent."""
        if turn == self._turn:
            self._heard_ms = max(0, min(ms, self._sent_ms))

    def interrupt(self, turn: int) -> None:
        """Set the pending exchange aside with only the part that reliably played."""
        if turn != self._turn:
            return
        budget = self._heard_ms / 1000 * SLOW_CHARS_PER_SECOND
        if self._all_sent and self._sent_ms:
            budget = self._weight * SAFE_SHARE * self._heard_ms / self._sent_ms
        question, reply = self._question, _heard_part(self._reply, budget)
        self._discard()
        if question:
            self._interrupted.append((turn, question, reply))

    def merged(self, turn: int) -> None:
        """The interrupted question was joined into the next one. Do not keep it twice."""
        self._interrupted = deque((row for row in self._interrupted if row[0] != turn), MAX_INTERRUPTED)

    def complete(self, turn: int) -> None:
        """Commit the pending exchange. Call only once the learner has heard the reply."""
        if turn != self._turn:
            return
        question, reply = self._question.strip(), self._reply.strip()
        self._discard()
        if question and reply:
            self._interrupted.clear()
            self._pairs.append((question, reply))
            while len(self._pairs) > 1 and sum(len(q) + len(r) for q, r in self._pairs) > MAX_TOTAL:
                self._pairs.popleft()

    def cancel(self, turn: int) -> None:
        """Forget the pending exchange, for example after a failed reply. Completed pairs stay."""
        if turn == self._turn:
            self._discard()

    def clear(self) -> None:
        """Forget all text, for example when the graph selection changes."""
        self._discard()
        self._pairs.clear()
        self._interrupted.clear()

    def messages(self) -> list[dict[str, str]]:
        """Return completed exchanges as new user and assistant messages, oldest first."""
        return self._messages(self._pairs)

    def interrupted(self) -> list[dict[str, str]]:
        """Return interrupted exchanges the same way. Unplayed text is never included."""
        return self._messages((question, reply or UNHEARD)
                              for _, question, reply in self._interrupted)

    @staticmethod
    def _messages(pairs):
        return [
            {"role": role, "content": content}
            for pair in pairs
            for role, content in zip(("user", "assistant"), pair)
        ]

    def _discard(self) -> None:
        self._turn = None
        self._question = self._reply = ""
        self._weight = self._sent_ms = self._heard_ms = 0
        self._all_sent = False
