# Antigravity Step 03 · Make the prediction easy to see

Review git status --short -uall. Preserve uncommitted work and the separate classroom preview. Work only in apps/web/src/lesson/MotionLesson.tsx and apps/web/src/lesson/motion.css. Leave the reducer, physics, speech, navigation, tests and packages to Codex.

## One task

Improve the visual contrast between a learner's original prediction and the measured result. Keep the Graphite canvas, mint evidence, amber playhead and existing controls. Run the built lab at /?lesson=motion. Choose Rises at the light and inspect the graph at 30 s and 40 s.

- Before the choice, show only the observed trace through A. Never reveal B or the correct option in advance, including accessible descriptions.
- After the choice, add a labelled dashed prediction from A towards 40 s. Use an illustrative endpoint of 80, 60 or 40 metres for rise, flat or fall. Label this as a sketch of direction. Do not describe it as a numerical learner answer. Keep axes fixed and use the existing graph scales.
- Keep actual motion solid and distinguish overlapping flat predictions with a subtle wider dashed outline. Keep both lines legible without colour. Give a short text equivalent and avoid per-frame screen reader announcements.
- Keep the cyclist's front wheel clear of the traffic light, improve small-screen labels and avoid a disabled Resume button when waiting for an answer. Preserve keyboard and reduced motion controls. Do not create a second timer.
- Do not add placeholder voice controls or fake AI messages. The live lab stays separate for this step.

## Verify

Build with npm.cmd --prefix apps/web run build -- --emptyOutDir=false. Run node tests/motion.cjs against the built lab on port 8765 with Playwright available. Test all three predictions at 1440×900 and 390×844. Check reset removes every dashed prediction and the initial choice remains hidden from the solution. Report screenshots and results. Leave changes uncommitted.
