# Motion voice lab · 25 December 2026

## Method

Headless Chrome used a muted output and a synthetic 1.86 s mono Bulbul question, “यहाँ पर डिस्टेंस क्यों नहीं बढ़ रहा है?” A browser MediaStream fed the real capture worklet. Each run selected AB once, then waited for each answer to drain before the next turn. No physical microphone, loudspeaker or student recording. Saaras v4 codemix → 105B Conversations → Bulbul v4 Flash. One speaker throughout. Each row below is a separate session on the same machine. Connection setup for STT precedes learner speech.

| Session | Turns | Server median / p95 (ms) | Browser median / p95 (ms) |
|---|---:|---:|---:|
| Default recognition settings | 3 | 1800 / 4050 | 3617 / 7368 |
| Fast stream, 350 ms silence | 3 | 1649 / 1888 | 2847 / 3177 |
| Same fast settings, shorter horizontal-line prompt | 5 | 786 / 961 | 1884 / 2156 |

Nearest-rank p95 equals the maximum in these small samples. The first two runs used worklet block start for the last speech frame (up to 8 ms early). The third used frame end. Network conditions, response length and warmed connections vary. These are smoke tests, insufficient to attribute improvements to individual changes. The 1200 ms browser median target remains unmet.

## Per-turn observations in milliseconds

All server columns share a clock starting when the response task begins after STT final. Voice ready measures configuration sent. Phrase marks the first handoff to synthesis. Audio marks the first nonempty packet at the server. Browser measures from the end of the last 40 ms frame above RMS 0.035 to the scheduled first sample above 1% amplitude on the AudioContext clock. It includes endpointing and leading silence and excludes physical output latency. It cannot establish actual audibility.

| Run | Text | Voice ready | Phrase | Audio | Browser |
|---|---:|---:|---:|---:|---:|
| Default | 3088 | 3057 | 3180 | 4050 | 7368 |
| Default | 1249 | 1134 | 1301 | 1541 | 3071 |
| Default | 1328 | 1368 | 1435 | 1800 | 3617 |
| Fast | 932 | 1048 | 1048 | 1649 | 2847 |
| Fast | 1049 | 1114 | 1148 | 1888 | 3177 |
| Fast | 399 | 398 | 474 | 757 | 1802 |
| Short | 390 | 466 | 466 | 786 | 1884 |
| Short | 392 | 401 | 432 | 700 | 1508 |
| Short | 340 | 441 | 441 | 765 | 1659 |
| Short | 401 | 465 | 492 | 811 | 2039 |
| Short | 498 | 541 | 581 | 961 | 2156 |

All five short-prompt turns transcribed the same question and described constant distance. Some questions ambiguous between total distance (60 m) and additional distance (0 m). Label stripping was added after this sample. Review wording with adult testers. Next measure endpoint delay and output timing independently, test pauses and real interruptions, then compare voices across at least 30 turns before choosing a demo voice.

## Reproduce

Use the README setup and build the main entry. Supply Chrome and make Playwright available to Node outside the app dependencies. Leave port 8765 free. Supply a synthetic raw mono signed 16-bit little-endian 24 kHz question outside Git. Each turn spends credits. The harness opens a temporary loopback server and prints timings only.

```powershell
node tests/voice-benchmark.cjs C:\temp\question.pcm 5
```

For offline UI regression, start Vite per Step 02 and run `node tests/classroom.cjs`. Override PREVIEW_ORIGIN for another local port. Expect failures until Step 02A is complete. Chrome requested /favicon.ico automatically on preview load and received 404. The test reports this separately.
