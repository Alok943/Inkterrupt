# Inkterrupt

## Hackathon showcase

Open [Featured lessons](https://inkterrupt-board-239831044724.asia-south1.run.app/?page=showcase). Start a lesson to hear the Hinglish explanation, pause to inspect the board, and change an input or answer a question. The three featured lessons cover Ohm’s law, balancing equations and the opening of *A Letter to God*.

The recorded explanations use Sarvam Bulbul v4 Pro (Mohit). The lesson board follows the playback position. Adaptive feedback is text. No live language model generates those recorded lessons at playback time. The separate live tutor defaults to Sarvam 105B Conversations and requires server credentials. The local review server can simulate tutor replies and should not be presented as a live model test.

**Point to the part you don’t understand. Interrupt the tutor. Ask “Yeh kaise hua?”** Inkterrupt lets learners ask questions in Hinglish while they work on a shared board. In the Class 9 motion lesson, draw a cyclist’s journey and ask why the line stays flat when she stops.

[Watch the 38-second demo](docs/inkterrupt-demo.mp4) · [Try the board](#try-the-board-without-a-key) · [Setup and live voice](#local-voice-lab) · [Voice measurements](docs/guided-benchmark.md)

The video shows a local exercise with prepared Hinglish audio. It demonstrates a wrong answer, a language change and a successful retry. Live microphone Q&A is separate.

## 26 December 2026 · From a graph to a shared board

**Available here** — Explore [interactive board components](apps/web/src/studio/visuals) with sample questions and diagrams. Select a step in a process, compare two quantities or follow an equation line by line. The preview runs locally with English and Hindi examples, without a microphone or API key.

**In development** — The voice playground builds a board as the tutor answers. Tap a step to interrupt and ask about it. We also improved follow-up context and buffered speech to reduce audio breaks. In a live trial, speech flowed more smoothly, but some words were mispronounced and board timing still needs work. The live playground is separate from the preview in this repository.

![A three-step cloud formation diagram with Water vapour condenses selected](docs/playground-example.png)

*Scripted example from the development build. The learner can ask about condensation without repeating the whole question.*

## Try the board without a key

Use Node 22.12+ and npm. From the repository root run

```sh
npm --prefix apps/web ci
npm --prefix apps/web run build
npm --prefix apps/web run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open the [board preview](http://127.0.0.1:5173/src/studio/visuals/preview.html). Select **Air cools** in the cloud diagram, then use the arrow keys and Enter to select the next step. Try **Redraw** and **Pause** in the simulator to see how a new explanation appears.

## Try the Class 9 exercise

With the same server running, try the distance–time graph.

1. Open [Draw her ride](http://127.0.0.1:5173/?lesson=draw). Choose **Hear the task** or read the story.
2. Mark **40 m at 20 s** and **0 m at 40 s**. Choose **Check graph**. The feedback asks what happens to the distance already covered.
3. Switch languages. The graph and first attempt stay in place. Move the second point to **40 m** and check again. Compare the two attempts. The horizontal line means time passes while total distance stays constant.
4. For live questions, follow the backend setup below and use [the backend-hosted exercise](http://127.0.0.1:8765/?lesson=draw). After a check, ask Mohit why your line is wrong. Moving a point ends the conversation so the tutor cannot keep explaining a stale graph.

The exercise text, axes, actions and feedback work in English, Hindi, Bengali, Marathi, Gujarati, Punjabi, Tamil, Telugu, Kannada, Malayalam and Odia. The surrounding navigation is English. Narration and live tutoring are Hinglish. The translations are awaiting native-speaker review.

## How the tutor works

Ask “Why is this part flat?” while pointing to the graph. The tutor uses the selected interval to explain what the cyclist is doing. You can interrupt the spoken answer to ask a follow-up.

| Step | Sarvam product | What Inkterrupt sends or receives |
| --- | --- | --- |
| Speech to text | **Saaras v4** (`saaras:v4`) | Streams microphone audio in `codemix` mode with `hi-IN` for mixed Hindi and English speech. |
| Answer generation | **Sarvam 105B Conversations** (`sarvam-105b-conversations`) | Uses the transcript, lesson facts, selected graph interval or drawing, and recent completed turns to generate a reply. |
| Text to speech | **Bulbul v4 Flash** (`bulbul:v4-flash`) | Streams the spoken Hinglish reply back to the browser. |

The [voice backend](apps/api/main.py) connects these three services. The [drawing exercise](apps/web/src/lesson/drawRide.ts) checks all 25 possible point combinations in code. Prepared audio and [local translations](apps/web/src/lesson/practiceLanguages.ts) let learners practise without a microphone or an API key.

For questions beyond the graph, start the backend and open the [general tutor](http://127.0.0.1:8765/?topic=open).

## Textbook PDFs · work in progress

An offline PyMuPDF tool is being tested on NCERT Class 9 Science chapters. It extracts passages from text-based PDFs, keeps PDF page numbers separate from printed page numbers, and stores worked solutions separately from student exercises. Reviewers can compare extracted lines against page images to catch missing text and formula errors.

The PDFs and extracted passages stay outside Git. The live tutor does not yet search these chapters or cite textbook pages. This workflow uses local PDF processing and makes no Sarvam Document AI calls.

## Browser checks

For the browser checks, install Chrome and Playwright (`npm install --no-save --package-lock=false playwright` in the repository root). After building, run `node tests/practice-languages.cjs`. This starts a temporary local server and checks both 360 px and 1280 px layouts.

Run `node tests/playground-visuals.cjs` to check the board preview at 320, 390, 768 and 1280 px. The test starts its own Vite server and checks keyboard selection, layout, maths formatting and simulated interruptions.

## Class 9 Science · Motion

Inkterrupt is for Classes 9–12. The first lesson uses a distance–time graph.
The live voice lab reuses the distance–time graph and opens on Reading graphs.
Choose Mohit, Kalpit, Ishita or Ritu and play a local AI voice sample before
starting the microphone. End the session to switch voices. Reload resets to Mohit.
The samples are Flash recordings. HTTP synthesis may sound different.

### Guided ride

Open [Learn with Mohit](http://127.0.0.1:8765/?lesson=guided) after building the app.
Prepared narration is included. To generate them, set INKTERRUPT_NARRATION_MODEL
to an expressive Bulbul model available to your account, then run
`python -m apps.api.prepare_motion` from the project root in the activated environment
before the web build. This makes seven billable synthesis calls and replaces the local clips.
Silent practice works without generation.

Start lesson plays prepared Hinglish narration with the mic off. The animation
uses the audio clock and jumps between checkpoints for reduced motion.
Choose a prediction at 20 simulated seconds. Ask Mohit freezes the ride and
opens live voice Q&A using the current graph readings. End Q&A closes the
microphone and returns to the lesson. Live questions use the voice lab backend.
Follow the same adult testing and privacy precautions as the voice lab.

Run `node tests/guided.cjs` with Chrome, Playwright and the local server running.
This accelerates narration and simulates denied mic access. For live benchmarking,
append a synthetic 24 kHz mono signed 16-bit little-endian raw PCM file path
and repeat count. The live option sends the synthetic question to Sarvam.
For startup, quiet turns and fresh sessions, see the [guided benchmark](docs/guided-benchmark.md).

## Local voice lab

Use Python 3.11+, uv, and Node 22.12+ with npm. Run from the repository root.

```powershell
uv sync --locked
npm.cmd --prefix apps/web ci
npm.cmd --prefix apps/web run build
uv run pytest -q
uv run uvicorn apps.api.main:app --host 127.0.0.1 --port 8765
```

Open the [motion voice lab](http://127.0.0.1:8765/) in Chrome or Edge. Rebuild after web edits.
The local connection check works without an API key. It does not verify account access.

For live sessions get a key at https://indus.sarvam.ai/key-management.
Put a single line `api_key = YOUR_KEY` in `~/.sarvam/credentials` (no extension).
Both the API MCP and the local backend read that file. SARVAM_API_KEY takes precedence.
Keep secrets outside the repo. Restart the MCP client after changing credentials.
Run `uv run python check_mcp.py` for tool discovery without inference.

Starting the microphone sends audio to Sarvam and can incur charges.
Use headphones. Select AB and ask “Yahaan distance kyun nahi badh raha?”
Try interrupting while the answer plays. End session closes the microphone.
Use adult testers only during prototyping.

The server timer starts at the reply task after final transcription. Browser timing
estimates the gap from the last locally detected speech frame to scheduled output.
See [voice measurements and reproduction](docs/voice-benchmark.md).

This loopback prototype has a simple energy gate. Noise and acknowledgements can
cancel speech. Until the first reply audio is sent, the server can join consecutive
transcripts within four seconds of transcript activity (500 characters combined).
Unrelated questions can merge in this window. The voice lab Interrupt button
discards the held question immediately. This is temporary speech repair only.
There is no durable learning history.

### Optional HTTP speech transport

The lab uses Flash WebSocket synthesis by default. The lab sends a public teacher ID with each socket.
INKTERRUPT_SPEAKER is the fallback for clients that omit the voice ID.
Set BENCH_VOICE to a lowercase teacher ID to benchmark a particular voice. Set INKTERRUPT_HTTP_TTS_MODEL to a model enabled for
Sarvam HTTP streaming and restart the server to opt in. Remove it to restore Flash.
HTTP mode uses one short reply per request (500 characters maximum), strips delivery
tags, and streams raw mono 24 kHz PCM. The firstPhrase timing in HTTP mode includes
waiting for the complete reply. No automatic retries or model changes occur mid-turn.
