# Class 9 Science · Motion milestone

The skill is distinguishing accumulated distance from a change in distance and using the change to calculate speed. A successful demo should show what the learner can do on a new problem. No claim about learning outcomes follows from one correct click.

## First exercise available

Open [the cyclist exercise](http://127.0.0.1:8765/?lesson=motion) after the README build. Run `node tests/motion.cjs` with Playwright and Chrome available. The exercise uses the shared motion fixture and an accelerated simulation clock. Five seconds of playback represent twenty seconds of motion. It is silent and independent of the microphone. The separate live lab still uses its full static graph.

## P0 exit criteria

1. Start a teacher-led Hinglish lesson with one selected voice. Narrate OA while the cyclist, counters and graph advance together. The current exercise implements the visual half. Keep the four existing lab choices.
2. At A, ask for a prediction. Keep AB hidden until the student commits. Compare their answer with the observed trace. Do not count a correction after a hint as independent.
3. Interrupt during AB by voice or pointer. Freeze audio and visuals, pass the revealed time, selected interval and prediction to the tutor. Reject future facts and stale turn events. Resume from the paused observation after a response. The live lab's full-graph prompt cannot enforce this yet.
4. Ask a changed calculation. Record the first response and any hint separately in session memory. Show a two-line recap of prediction and calculation, then clear it on restart.
5. Verify with consenting adult testers. Aim for under 200 ms to stop playback and under 2 s median speech-end to first scheduled audio over 30 measured turns. Report tail latency and any missed stops. These are engineering goals.

## Demo stretch

While stopped at A, ask what would happen if the signal stayed red ten more seconds. Leave the original ride visible, extend the alternate stop to 50 s and let the learner predict the new arrival time. Both cyclists then ride at 3 m/s. Compare arrival at 120 m after 60 s versus 70 s. Resume the original lesson intact. Keep the alternate board separate from the fixed OA/AB/BC fixture. Defer other subjects and arbitrary topic generation.

## Build order in IST

- Dec 25 · Prediction exercise, graph contracts and interruption tests.
- Dec 26 · Teacher-led narration, pause and resume on the shared board.
- Dec 27 · Assessment, recap, timing tests and P0 decision.
- Dec 28 · Add the alternate red-light run if P0 passes. Otherwise fix reliability.
- Dec 29 · Freeze features, rehearse, check submission instructions on Discord and submit before midnight.

The [official FAQ](https://www.sarvam.ai/year-end-hackathon/faq) lists midnight at the beginning of Dec 30, 2026 IST as the cutoff and distinguishes progress updates from final submission.
