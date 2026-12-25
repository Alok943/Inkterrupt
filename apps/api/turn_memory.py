"""Short-term memory of heard exchanges. Create one per voice socket."""
from collections import deque

MAX_CHARS = 500
MAX_PAIRS = 2


class TurnMemory:
    def __init__(self):
        self._latest = 0  # Highest turn begun. Survives clear() so late events stay stale.
        self._turn = None  # Turn of the pending exchange, if any.
        self._question = ""
        self._reply = ""
        self._pairs = deque(maxlen=MAX_PAIRS)

    def begin(self, turn: int, question: str) -> None:
        """Start a pending exchange. Any earlier unfinished one is forgotten."""
        if turn <= self._latest:
            return
        self._latest = self._turn = turn
        self._question = question.strip()[:MAX_CHARS]
        self._reply = ""

    def append(self, turn: int, text: str) -> None:
        """Add a caption chunk to the pending reply, up to the cap."""
        if turn != self._turn:
            return
        if not self._reply:
            text = text.lstrip()  # Leading blanks are trimmed anyway. Do not spend the cap on them.
        self._reply += text[:MAX_CHARS - len(self._reply)]

    def complete(self, turn: int) -> None:
        """Commit the pending exchange. Call only once the learner has heard the reply."""
        if turn != self._turn:
            return
        question, reply = self._question.strip(), self._reply.strip()
        self._discard()
        if question and reply:
            self._pairs.append((question, reply))

    def cancel(self, turn: int) -> None:
        """Forget the pending exchange. Completed pairs stay."""
        if turn == self._turn:
            self._discard()

    def clear(self) -> None:
        """Forget all text, for example when the graph selection changes."""
        self._discard()
        self._pairs.clear()

    def messages(self) -> list[dict[str, str]]:
        """Return new user and assistant messages, oldest first."""
        return [
            {"role": role, "content": content}
            for pair in self._pairs
            for role, content in zip(("user", "assistant"), pair)
        ]

    def _discard(self) -> None:
        self._turn = None
        self._question = self._reply = ""
