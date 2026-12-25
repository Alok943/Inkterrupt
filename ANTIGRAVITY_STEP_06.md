# Antigravity · Step 06 · Live coaching on the student's graph

Work on an isolated presentation layer for [Draw her ride](http://127.0.0.1:8765/?lesson=draw). Codex is implementing the real session and SVG overlay in parallel. Read current drawing code and git status before editing. Preserve Step 05 and all other uncommitted work.

## Exclusive ownership

Create or refine **apps/web/src/lesson/drawCoach.css** and add **tests/draw-coach-layout.cjs** only. Codex imports the CSS and owns all JSX, behavior, drawing logic, prompts, transport and integration tests. Do not edit RideDrawing.tsx, drawRide.css, motion.css, session.ts, main.py or Claude's work. No commits, pushes, package installs, server restarts, provider calls or new mock UI. Use the existing Graphite + Studio direction. Defer broad redesign.

## DOM contract

The drawing board and feedback panel remain side by side on desktop and stacked on phones. Select within .drawing only. Keep the original SVG polyline, radio targets, readouts and action positions stable.

- .draw-coach inside .draw-help appears only after Check graph. It has data-live="true" or "false". Idle button .coach-ask reads “Ask Mohit about my graph · Use mic”. Live button .coach-end reads “End Q&A”. .coach-note carries instructions or an accessible failure. Local narration stops on Ask. Point edits, clear, retry, navigation and tab hide close Q&A.
- .draw-coach .turn-panel comes from apps/web/src/turns.tsx. Keep the real connection state, speaker cue and checks readable at all widths. Preserve the phase names opening, linking, listen, hearing, thinking, speaking and retry. .coach-transcript contains the question and answer. Long Hindi and English lines wrap. Keep End Q&A easy to reach above long transcripts. No fabricated readiness, pulse when idle, avatar or microphone auto-start.
- .draw-plot svg line.coach-segment uses data-mark="matched" or "focus". The attributes on the SVG already provide usable defaults. Matched indicates a verified segment. Focus is the student's own segment under discussion. Reinforce focus with a distinguishable stroke pattern or outline and adequate contrast. Never obscure handles, axes or change coordinates. No answer line, no automatic drawing. .coach-focus labels the time interval in words. Keep it visible near the graph without covering any target. Avoid layout shift when a cue appears. No continuous flashing. Respect prefers-reduced-motion.

## Parallel workflow and tests

Start CSS from the contract while Codex wires it up. Build after the new markup arrives. If it is not yet present, leave checks explicitly pending and report that. Use npm.cmd --prefix apps/web run build -- --emptyOutDir=false and ephemeral serveLesson()/installFakes from tests/offline-lesson.cjs. Do not replace the running API or edit shared helpers. Use Chrome with synthetic media only. Choose 40 then 0, Check graph, Ask, then use the fake socket's emit method for question, drawFocus with data "second", text and synthetic audio. Focus is visible while speaking. Also check denial and End Q&A. No external calls.

At 390 × 844, 768 × 1024, 1440 × 900 and 720 × 450 check no horizontal overflow, clear focus rings, legible feedback and accessible controls. Confirm graph targets remain at least 44 × 44 CSS pixels and do not shift or overlap. Confirm idle, speaking, long transcript, edit and retry states. Run tests/draw.cjs and tests/draw-handoff.cjs when available. Report changed files, results, screenshots and skipped checks. Leave changes uncommitted for Codex review.
