# Inkterrupt

Interrupt a Hinglish tutor, point to a step, and try the problem yourself.

## Phase 0 voice lab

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
Use headphones. Ask a short question about binary search and interrupt the answer.
End the session to stop the microphone. The displayed timing begins at final
transcription and ends at server receipt of the first speech chunk. It excludes
speech endpointing and playback. Capture real end-to-end timings separately.

This is a loopback-only prototype. Each question is independent. The energy gate
can trigger on noise. No lesson state, board, acknowledgement handling or durable
storage yet. See [design](docs/technical-spec.md) for the planned experience.
