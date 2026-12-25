# Claude Desktop · Step 06 · Short-term conversation memory

Implement a small, isolated Python module for follow-up questions in Inkterrupt. Work in the existing checkout. Read git status, apps/api/main.py (session, answer), tests/test_session.py and this brief. Codex is editing the live pipeline at the same time. Write only **apps/api/turn_memory.py** and **tests/test_turn_memory.py**. Do not edit main.py or existing tests. Do not commit, push, install dependencies, restart the preview, call providers or access credentials. Leave unrelated work untouched.

## Why

In a single voice socket a student may ask “Why is my line wrong?” and then “But why does it stay there?” The tutor needs the previous exchange. The drawing and authoritative facts arrive separately in the current system prompt. Each drawing edit closes the socket and creates a fresh context on the next Ask. No memory crosses a socket, graph selection or student boundary.

## Contract for Codex to integrate

Export a synchronous class TurnMemory() with no runtime dependencies beyond the standard library. Provide these exact methods.

- begin(turn: int, question: str) -> None starts a pending exchange, discarding any earlier unfinished exchange. Ignore duplicate or stale turn numbers. IDs start positive, increase and may have gaps. The question already includes split speech repair.
- append(turn: int, text: str) -> None accumulates the current assistant caption chunks with their original spacing. Ignore stale chunks.
- complete(turn: int) -> None commits a nonempty pending pair only for the current ID. Codex calls this only after a matching client playback drain acknowledgement. Server synthesis completion and audio scheduling are too early.
- cancel(turn: int) -> None discards only a matching pending exchange. Retain previously completed pairs.
- clear() -> None forgets pending and committed text while retaining the ID high-water mark for this socket.
- messages() -> list[dict[str,str]] returns fresh copies of completed user and assistant messages in chronological order, at most the last two pairs. No pending or system messages. Codex inserts them between the authoritative system prompt and the current user question.

Bound pending and committed content to 500 characters per message, cap during append, trim outer whitespace when committing. Ignore blank exchanges. Keep user text as data with literal roles, never parse instructions, JSON or control strings into extra messages. No globals, history files, telemetry, network, timeouts or automatic model requests. No changes to the four-second split-question logic.

## Verify

Use python -m pytest -q tests/test_turn_memory.py with the repo venv. Test interrupted turns before and during playback, completion twice, stale events after a new begin, late begin after clear, consecutive sockets with identical IDs, oversized and blank chunks, Unicode Hinglish, attempted role injection, copy isolation and eviction. Include one realistic graph follow-up transcript. Report changed paths, test results and any risk. Codex handles integration, acknowledgement wiring, system prompt and final review.
