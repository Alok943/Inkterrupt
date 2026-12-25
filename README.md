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
cancel speech. Answers are independent and ungraded. No durable learning history.

### Optional HTTP speech transport

The lab uses Flash WebSocket synthesis by default. The lab sends a public teacher ID with each socket.
INKTERRUPT_SPEAKER is the fallback for clients that omit the voice ID.
Set BENCH_VOICE to a lowercase teacher ID to benchmark a particular voice. Set INKTERRUPT_HTTP_TTS_MODEL to a model enabled for
Sarvam HTTP streaming and restart the server to opt in. Remove it to restore Flash.
HTTP mode uses one short reply per request (500 characters maximum), strips delivery
tags, and streams raw mono 24 kHz PCM. The firstPhrase timing in HTTP mode includes
waiting for the complete reply. No automatic retries or model changes occur mid-turn.
