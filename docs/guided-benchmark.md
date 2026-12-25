# First question in the guided ride

## Reproduce

Build the web app. With Playwright and Chrome available, run the offline checks first.

```powershell
node tests/guided-back.cjs
node tests/guided-benchmark.cjs
```

The seven offline cases include two synthetic replies and five deliberate failures. Quiet speech can receive a reply while the app's loudness gate has no timing estimate. Missing estimates are labelled unmeasured and excluded from that metric's median. The browser Back test requires Chrome's back-forward cache.

For a live run, start the local API on port 8765 with the guided clips available. Each attempt uses Sarvam credits. Supply your own synthetic 24 kHz mono signed 16-bit little-endian PCM and set the speech-end offset for that specific clip. The example uses the offset from this run.

```powershell
node tests/guided-benchmark.cjs --live question.pcm --speech-end-ms 1940 --sessions 10 --at-stop
```

The optional at-stop mode seeks the narration, chooses Falls and asks near 25.5 simulated seconds. Default mode asks during the opening ride. Each question opens a new browser context and voice socket, with one shared browser and running API. The test waits until the first response finishes playback. It checks turn completion without grading the content.

## Live sample

Synthetic question “यहाँ पर डिस्टेंस क्यों नहीं बढ़ रहा है?” sent through the browser capture worklet. The 2.02 s clip has a fading final syllable. The 1.94 s end marker is an estimate from the waveform, with near silence thereafter. The same clip was used in each session.

- Startup measures Ask click to the Speak now cue, with synthetic capture bypassing microphone permission and hardware startup.
- Reply measures the clip's speech-end marker to the first scheduled sample above 1% amplitude. The input stream and output contexts use separate clocks mapped to browser time, with tens of milliseconds of possible error.
- App estimate uses the last 40 ms capture frame above the local speech threshold. This can differ from the synthetic marker. Neither method measures audible output at the speaker.

Answered 10 of 10 attempts. All times below are milliseconds.

| Metric | Measured | Minimum | Median | Maximum |
| --- | ---: | ---: | ---: | ---: |
| Startup | 10 | 468 | 612 | 1704 |
| Reply | 10 | 1695 | 1884 | 2290 |
| App estimate | 10 | 1785 | 1978 | 2369 |

| Session | Outcome | Startup | Reply | App estimate |
| ---: | --- | ---: | ---: | ---: |
| 1 | answered | 1704 | 2290 | 2369 |
| 2 | answered | 583 | 1695 | 1785 |
| 3 | answered | 617 | 1883 | 1984 |
| 4 | answered | 606 | 1885 | 1972 |
| 5 | answered | 468 | 1866 | 1953 |
| 6 | answered | 650 | 1707 | 1808 |
| 7 | answered | 859 | 1714 | 1807 |
| 8 | answered | 598 | 1996 | 2096 |
| 9 | answered | 705 | 1982 | 2079 |
| 10 | answered | 600 | 1943 | 2045 |

One repeated synthetic question provides a baseline only. Test soft voices, natural pauses, background noise and real devices separately.
