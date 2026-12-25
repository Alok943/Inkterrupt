# Step 05 · Draw her ride

## Assignment

Connect the working drawing exercise to the end of the Class 9 Motion lesson. This is a small MVP integration pass. Defer visual redesign. Read the current source and run `git status --short` first. Preserve all uncommitted classroom and Claude changes. Work in the existing checkout.

- Guided lesson [open locally](http://127.0.0.1:8765/?lesson=guided)
- Drawing exercise [open locally](http://127.0.0.1:8765/?lesson=draw)
- Silent practice [open locally](http://127.0.0.1:8765/?lesson=motion)

The drawing route, grading, accessible input, hints, first-attempt comparison and local Mohit audio already work. Run them before editing. Keep a single implementation.

## 1 · Connect the two pages

In `apps/web/src/lesson/MotionLesson.tsx`, find the feedback branch for `done && answer !== null`. Add a clear primary link labelled “Draw her ride →” to `/?lesson=draw` alongside the secondary Try again button. Include one short line of context such as “Now turn a new story into a graph.” Offer it for every submitted speed answer, including zero. A student who made a mistake should still get a chance to draw.

- In guided mode, keep the next action unavailable during live Q&A. Do not let navigation compete with active narration. Use the existing guide.live and guide.playing values. Keep a stable place for the action and explain when it becomes available. If audio fails, allow progression. Preserve the existing feedback focus behavior.
- In silent mode, offer the link immediately after the answer. Do not start speech or request microphone permission on navigation.
- Use ordinary same-tab navigation. Preserve the original ride, prediction, numerical challenge, Try again and Reset flows. Keep Back navigation under the existing page lifecycle logic. Do not change useGuide or introduce a parallel session.
- On the drawing page, retain a clear link to the guided lesson. Keep the exercise available by direct URL. No automatic redirects, interstitial modal or new global navigation.

## 2 · Keep the plot usable

Make only the layout and instruction changes needed for a student to understand the exercise. In `apps/web/src/lesson/RideDrawing.tsx` and `drawRide.css`, show a short instruction before interaction, for example “Tap one dot in each time column. You can move either point.” Keyboard users can Tab between columns and use arrow keys to select a height. Keep the current task and feedback text readable without audio.

Keep the origin fixed. Each time column has five selectable heights, 0 through 80 metres in steps of 20. Leave at least 44 × 44 CSS pixels per target. Keep the actual dot and the drawn endpoint aligned at every size. Use visible focus and text feedback alongside colour. Place the two current readings close to the graph. Verify 390 × 844, 768 × 1024, 1440 × 900 and 200% browser zoom. Allow vertical scrolling. Keep every target and axis label visible without horizontal scrolling.

Use the Graphite + Studio colours already in the lesson. Keep the student line amber before checking and use mint for success. Do not overlay an answer line, preselect points or show the correct second height before submission. Keep both selected points visible after an error. A revised point clears stale feedback and stops the old audio. No automatic retry or reset.

## 3 · Existing contract, owned by Codex

- `drawRide.ts` owns the story, allowed heights, reducer, classification and coaching text. Drawing coordinates are total distances in metres at 20 and 40 seconds. The first submitted pair is kept in memory through corrections. Clear points retains that first attempt. New attempt after success starts a fresh exercise.
- `RideDrawing.tsx` owns the radio controls, SVG trace and playback. Preserve group names, native controls, accessible button names, live status, and audio cleanup. The student may plot in either order.
- Hear the task and Hear feedback play local Hinglish narration. Files are optional. Missing clips must leave the exercise usable. Keep “Mic off” truthful. Live questions about the drawn line are a separate Codex integration. Do not add an Ask button, simulated connection or placeholder transcript.
- Do not edit the reducer, fixtures, `main.tsx`, speech scripts, generated WAVs, backend, session.ts, useGuide.tsx, Claude's benchmark files or the standalone classroom preview. Keep new CSS scoped to the drawing or feedback action.

## 4 · Acceptance checks

| Action | Expected |
| --- | --- |
| Open guided lesson, submit 0, 3 or 12 m/s | Existing feedback plays. Draw link becomes available after speech ends |
| Enter live Q&A during feedback | Finish Q&A before navigating. No two voices overlap |
| Open drawing directly or from silent practice | Empty graph with origin only. Mic off. No autoplay |
| Choose one point | Check graph remains disabled |
| Choose 60 then 60 | Hint identifies 60 m at the first checkpoint without claiming to know the student's reasoning |
| Choose 20 then 40 | Hint addresses the first interval before the wait |
| Choose 40 then 0 or 20 | Distinguish zero speed from zero total, or explain decreasing distance |
| Choose 40 then 80 | Ask about distance added while waiting |
| Change only the second point to 40, then check | Success compares the first submitted pair and the corrected pair |
| Stop audio, change a point, hide the page or navigate | No stale audio continues |
| Clear points, New attempt, keyboard and touch | Correct reset semantics, visible focus, no overlap or clipped targets |

From the repository root with the existing local server and Playwright available, run:

```powershell
npm.cmd --prefix apps/web run build -- --emptyOutDir=false
node tests/draw.cjs
node tests/motion.cjs
node tests/guided.cjs
```

The drawing test checks all 25 pairs, touch, keyboard and unavailable audio. Set DRAW_AUDIO=1 only when the local drawing clips are present. Do not regenerate clips or call live providers. Add a small browser test for the new handoff in a separate file if practical. Never weaken existing assertions.

Return changed paths, test results, remaining issues and screenshots of the transition, first wrong graph and corrected graph on mobile and desktop. Leave changes uncommitted for review.
