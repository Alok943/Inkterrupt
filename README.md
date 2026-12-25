# Inkterrupt

Interrupt a Hinglish tutor, point to a step, and try the problem yourself.

## Class 9 Science · Motion

Inkterrupt is for Classes 9–12. The first lesson uses a distance–time graph.
The Graphite + Studio [classroom preview](ANTIGRAVITY_STEP_02.md) is simulated.
See the [classroom review](ANTIGRAVITY_STEP_02B.md) for remaining UI work.
The live voice lab reuses the distance–time graph and opens on Reading graphs.
Choose Mohit, Kalpit, Ishita or Ritu and play a local AI voice sample before
starting the microphone. End the session to switch voices. Reload resets to Mohit.
The samples are Flash recordings. HTTP synthesis may sound different.

### Guided ride

Open [Learn with Mohit](http://127.0.0.1:8765/?lesson=guided) after building the app.
The narration files are local. To generate them, set INKTERRUPT_NARRATION_MODEL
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
See [Step 04](ANTIGRAVITY_STEP_04.md) for the classroom design brief.

## Local voice lab

Use Python 3.11+, uv, and Node 22.12+ with npm. Run from the repository root.

```powershell
uv sync --locked
npm.cmd --prefix apps/web ci
npm.cmd --prefix apps/web run build
uv run pytest -q
uv run uvicorn apps.api.main:app --host 127.0.0.1 --port 8765
```

Open http://127.0.0.1:8765 in Chrome or Edge. Rebuild after web edits.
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
