# Antigravity Step 03A · Keep the next action clear

Read Step 03. Run git status --short -uall first. Preserve uncommitted work and edit only apps/web/src/lesson/MotionLesson.tsx and motion.css. Keep the working graph, physics, three predictions, reset and silent mode. No provider, microphone, package or timer changes.

## Findings from the rebuilt Chrome preview

1. Keyboard focus falls back to BODY when the previous action is removed or disabled. At 20 s use Enter to choose Rises. Tab goes to Voice lab at the top of the page. Move focus to the prediction group or its first button upon reaching A, to Test prediction (or +5 seconds in reduced motion) after choosing, and to the new question at 40 s. After an answer, make the feedback and Try again reachable. Use refs on transitions only, without selecting an answer, stealing focus from unrelated controls or refocusing every frame.
2. The instructions at lines 259 and 267 can contradict the controls. Pause before 20 s and the UI says Start ride when the button is Resume. Choose Rises then advance to 30 s using +5 seconds. The instructions still say Test prediction when only Resume is available. Derive guidance from the actual available action, including Pause and reduced motion. Hide the disabled Resume and step buttons at 40 s. Keep Reset.
3. At 390 px the sketch pill text renders at about 8.3 CSS px and tick labels at about 10.2 px after SVG scaling. Use a readable HTML legend in place of the tiny pill on narrow screens, or resize the label and its background together. Aim for at least 12 rendered CSS px on essential labels. Preserve both axes, marker visibility and the solid/dashed distinction. Avoid repeating the same prediction in the pill, legend and heading.
4. When a learner predicts Falls, explain why cumulative distance cannot decrease, even on a return trip. Keep the explanation hidden until the test finishes. Do not change the simulation.

## Verify

Build with npm.cmd --prefix apps/web run build -- --emptyOutDir=false. Run node tests/motion.cjs with Playwright against the built lab. At 1440×900 and 390×844, test both normal and reduced motion. Complete a run using only Tab, Shift+Tab, Enter and Space. Check Rises, Stays flat and Falls, manual stepping, pause and resume, wrong and correct answers, Try again and Reset. Report actual focus order, guidance at 30 s, mobile label sizes and screenshots. Leave uncommitted.
