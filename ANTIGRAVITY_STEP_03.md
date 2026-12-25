# Antigravity Step 03 · Make the prediction easy to see

Review git status --short -uall. Preserve uncommitted work and the separate classroom preview. Work only in apps/web/src/lesson/MotionLesson.tsx and apps/web/src/lesson/motion.css. Leave the reducer, physics, speech, navigation, tests and packages to Codex.

## One task

Improve the visual contrast between a learner's original prediction and the measured result. Keep the Graphite canvas, mint evidence, amber playhead and existing controls. Run the built lab at /?lesson=motion. Choose Rises at the light and inspect the graph at 30 s and 40 s.

- Before the choice, show only the observed trace through A. Never reveal B or the correct option in advance, including accessible descriptions.
- After the choice, add a labelled dashed prediction from A towards 40 s. Use an illustrative endpoint of 80, 60 or 40 metres for rise, flat or fall. Label this as a sketch of direction. Do not describe it as a numerical learner answer. Keep axes fixed and use the existing graph scales.
- Keep actual motion solid and distinguish overlapping flat predictions with a subtle wider dashed outline. Keep both lines legible without colour. Give a short text equivalent and avoid per-frame screen reader announcements.
- Keep the cyclist's front wheel clear of the traffic light, improve small-screen labels and avoid a disabled Resume button when waiting for an answer. Preserve keyboard and reduced motion controls. Do not create a second timer.
- Do not add placeholder voice controls or fake AI messages. The live lab stays separate for this step.

## First interaction and waiting states

Open [the motion exercise](http://127.0.0.1:8765/?lesson=motion) directly. This exercise is silent and runs locally. Keep it usable when the voice service is unavailable. Do not start the microphone or call a model.

- On entry show the cyclist at 0 m, the clock at 0 s and the first action. Keep Start ride within the first viewport at both test sizes. With reduced motion, show +5 seconds instead.
- Start ride must give immediate feedback. Confirm the control changes to Pause and both the clock and cyclist advance. With reduced motion, one step must show 5 s and 15 m. Validate the change on screen rather than inferring success from a click.
- At 20 s, stop at 60 m and make the prediction prompt and three choices easy to find. After a choice, show the selected direction and the next action, Test prediction or +5 seconds. Never auto-select an answer.
- Keep instructions tied to real actions. Avoid simulated teacher dialogue, filler such as “Yes”, “Right” or “Let me think”, ornamental loading loops and false connected states. If the simulation stalls, report the exact step, browser and console error to Codex. Do not mask it with a timer.

Live narration, timeouts, reconnect behaviour and measuring time to the first useful spoken explanation remain Codex work.

## Verify

Build with npm.cmd --prefix apps/web run build -- --emptyOutDir=false. Run node tests/motion.cjs against the built lab on port 8765 with Playwright available. Test all three predictions at 1440×900 and 390×844. Check reset removes every dashed prediction and the solution stays hidden until the learner tests a prediction. Report screenshots and results. Leave changes uncommitted.
