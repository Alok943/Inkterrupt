# Step 04 · One guided classroom

Open /?lesson=guided on the local API preview. Work on this route in apps/web/src/lesson/MotionLesson.tsx and motion.css. Keep /?lesson=motion as silent practice and / as the voice lab. The standalone classroom preview is a design reference only.

## Student experience

1. Carry Graphite + Studio into the working lesson. Use the existing graphite canvas, mint action and amber tracking dot. Keep time, distance, cyclist and trace visible together. Keep one lesson title and a compact link to silent practice.
2. Keep the current teacher cue and primary action visible at 390 × 844 while the student watches the graph. Use normal flow or a reserved sticky strip. No overlay on the axes or choice buttons. Keep the connection checks accessible behind a disclosure on narrow screens. Move the reset action next to transport controls.
3. Before starting, say that Mohit teaches in Hinglish and the microphone is optional. During prepared audio show “Mohit is speaking · Mic off”. Ask Mohit should clearly say it opens the microphone for live Q&A. Show “Speak now” only when the live session is listening. Keep End Q&A visible through permission, connection, reply and recovery.
4. At 20 s place all three predictions in view beside or immediately below the graph. A choice starts the comparison. At 40 s show the prediction, actual trace and new speed question. Keep keyboard focus visible. Return focus to Start lesson on reset, including during the first ride, and to the relevant action after ending Q&A. Never move focus on animation frames.
5. Respect reduced motion. Keep axes legible at 768 px, avoid 9 px tick labels. Verify no horizontal overflow at 390, 768 and 1440 px and at 200% zoom.

## Ownership and verification

Use the existing guide.controls, TurnPanel and ride state. Coordinate any changes to the hook with Codex. Do not change transport, audio timing, the motion reducer, prompts or voice IDs. No mock connection state, automatic mic activation, invented lesson progress or extra dashboard. Keep all working fallback links.

Run the web build and tests/guided.cjs without arguments against the local API, plus tests/motion.cjs. Report changed files, screenshots for ready, prediction and live states, and any unverified checks. Leave the work uncommitted for review.
