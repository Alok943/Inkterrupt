"""Temporary local text log for reviewing conversations. Off unless INKTERRUPT_REVIEW=1.

One JSON line per turn, one file per voice session. No audio, keys or provider errors.
Files stay in docs/private/conversations, which Git ignores. They hold what a learner said:
never commit, upload or paste them publicly. Delete the folder when the review is done.

Read the latest session with: python -m apps.api.review_log
"""
from datetime import datetime
import json
import logging
import os
from pathlib import Path
from uuid import uuid4

log = logging.getLogger(__name__)
FOLDER = Path(__file__).resolve().parents[2] / "docs/private/conversations"


def enabled():
    # Never save visitors' conversations on a public server, whatever the flag says.
    return os.getenv("INKTERRUPT_REVIEW") == "1" and os.getenv("INKTERRUPT_ENV") != "prod"


def folder():
    return Path(os.getenv("INKTERRUPT_REVIEW_DIR") or FOLDER)


class ReviewLog:
    """A failed write must never interrupt a lesson, so logging stops quietly instead."""
    def __init__(self, **session):
        self._turn = None
        self._row = {}
        self._path = None
        if enabled():
            now = datetime.now()
            self._path = folder() / f"{now:%Y%m%d-%H%M%S}-{uuid4().hex[:6]}.jsonl"
            self._write({"event": "session", **session})

    def begin(self, turn, question, **context):
        self.end(self._turn, "replaced by a new question")
        self._turn = turn
        self._row = {"event": "turn", "turn": turn, "question": question, "reply": "", "ms": {}, **context}

    def add(self, turn, **context):
        if turn == self._turn:
            self._row.update(context)

    def text(self, turn, value):
        if turn == self._turn:
            self._row["reply"] += value

    def mark(self, turn, name, ms):
        if turn == self._turn:
            self._row["ms"][name] = ms

    def end(self, turn, status, **extra):
        if turn is None or turn != self._turn:
            return
        self._turn = None
        self._write({**self._row, "reply": self._row["reply"].strip(), "status": status, **extra})

    def note(self, event, **details):
        """Why something stopped. These lines answer "why did it disconnect?"."""
        self._write({"event": event, **details})

    def board_event(self, message, board, turn):
        action = message.get("action")
        if action not in ("reveal", "point", "clear", "pause", "resume", "interrupt", "start", "gap"):
            return
        ms, key = message.get("ms"), message.get("id")
        if type(ms) is not int or not 0 <= ms <= 86_400_000:
            return
        if type(message.get("turn")) is not int or message["turn"] != turn:
            return
        # Labels always come from the server's own board, never from client text.
        if action in ("start", "gap"):
            duration = message.get("duration")
            if type(duration) is int and 0 <= duration <= 86_400_000:
                self.note("audio." + action, turn=turn, playback_ms=ms, duration_ms=duration)
            return
        details = {}
        if action in ("reveal", "point"):
            if not isinstance(key, str) or key not in board.items:
                return
            details = {"id": key, "label": board.items[key]["selected"]}
        self.note("board." + action, turn=turn, playback_ms=ms, **details)

    def close(self):
        self.end(self._turn, "session ended before playback finished")

    def _write(self, row):
        if not self._path:
            return
        try:
            self._path.parent.mkdir(parents=True, exist_ok=True)
            with self._path.open("a", encoding="utf-8") as file:
                file.write(json.dumps({"time": datetime.now().isoformat(timespec="seconds"), **row}, ensure_ascii=False) + "\n")
        except OSError as exc:
            self._path = None
            log.warning("Review log stopped: %s", type(exc).__name__)


def readable(path):
    lines = []
    for raw in path.read_text(encoding="utf-8").splitlines():
        row = json.loads(raw)
        if row["event"] == "session":
            lines.append(f"# {row['time']} · {row.get('lesson')} · level {row.get('level') or 'default'}")
            continue
        if row["event"] in ("audio.start", "audio.gap", "speech.segment"):
            value = row.get("duration_ms", row.get("start_ms"))
            lines.append(f"    [{row['turn']}] {row['event']} {value} ms")
            continue
        if row["event"].startswith("board."):
            detail = " → ".join(row.get("labels", [])) or row.get("label", "")
            timing = f" at {row['playback_ms']} ms" if "playback_ms" in row else ""
            lines.append(f"    [{row['turn']}] {row['event']}{timing} {row.get('kind', '')} {detail}".rstrip())
            continue
        if row["event"] != "turn":
            lines += ["", f"-- {row['time'][11:]} {row['event']} {row.get('reason') or row.get('error') or row.get('code') or ''}"]
            continue
        lines += ["", f"[{row['turn']}] You: {row['question']}", f"    Tutor: {row['reply'] or '(nothing generated)'}",
                  f"    Status: {row['status']}"]
        if row.get("heard"):
            lines.append(f"    Heard (estimate): {row['heard']}")
        facts = [f"{k}={row[k]}" for k in ("selected", "purpose", "details", "remembered") if row.get(k)]
        lines.append("    " + " · ".join([*facts, *(f"{k} {v} ms" for k, v in row["ms"].items())]))
    return "\n".join(lines)


if __name__ == "__main__":
    import sys
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    files = sorted(folder().glob("*.jsonl"))
    chosen = files if "--all" in sys.argv else files[-1:]
    print("\n\n".join(readable(path) for path in chosen) or "No recorded conversations yet.")
