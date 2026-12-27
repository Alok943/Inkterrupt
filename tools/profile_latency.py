"""Small synthetic latency profile. Explicit --run incurs API charges and is capped.

python -m tools.profile_latency tts --run --rounds 4
python -m tools.profile_latency turns --run --port 8791

No learner input. Prints timings only, never reply text or keys.
"""
import argparse
import asyncio
import base64
import json
import os
from pathlib import Path
import statistics
import subprocess
import sys
from time import perf_counter

import httpx

ROOT = Path(__file__).resolve().parents[1]
MAX_CHARS = 3000  # Per invocation, counted before each synthesis request.
RATE = 24000
VOICE = "mohit_hi_conversational"
PHRASES = ["The curve meets the horizontal axis at two separate points.",
           "This straight line rises by three units for every step.",
           "Both sides stay equal when we subtract the same number.",
           "A wider parabola has a smaller number before x squared.",
           "The product of the two factors is zero at each root.",
           "Each branch of this graph stays on one side of the axis."]
QUESTIONS = [("en", "Why does this graph cross the x axis at two points?"),
             ("en", "Can you explain that with a smaller number?"),
             ("en", "What happens if the constant becomes zero?")]


def playback(packets, prebuffer=0.24, recover=0.48):
    """Browser playout model. packets are (arrival seconds, PCM bytes).

    Returns the audible start, seconds of starvation, and the audio duration.
    """
    clock, waiting, need, gaps, start = 0.0, 0.0, prebuffer, 0.0, None
    total = sum(len(p) for _, p in packets) / 2 / RATE
    for i, (at, pcm) in enumerate(packets):
        if start is not None and not waiting and at > clock:
            need = recover
        waiting += len(pcm) / 2 / RATE
        if waiting >= need or i == len(packets) - 1 or (start is not None and at <= clock):
            if start is None:
                start = clock = at
            elif at > clock:
                gaps += at - clock
                clock = at
            clock += waiting
            waiting, need = 0.0, 0.0
    return start, gaps, total


def leading_silence(pcm):
    samples = memoryview(pcm[:len(pcm) & ~1]).cast("h")
    return next((i / RATE for i, v in enumerate(samples) if abs(v) > 327), None)


def describe(start, packets):
    if not packets:
        return {"error": "no audio"}
    audible, gaps, total = playback([(at - start, p) for at, p in packets])
    pcm = b"".join(p for _, p in packets)
    ms = lambda v: None if v is None else round(v * 1000)
    return {"firstPcm": ms(packets[0][0] - start), "play": ms(audible), "silence": ms(leading_silence(pcm)),
            "last": ms(packets[-1][0] - start), "audio": ms(total), "starved": ms(gaps)}


async def http_tts(client, secret, model, text, rate=RATE):
    start, packets, headers = perf_counter(), [], None
    body = dict(model=model, text=text, speaker=VOICE, language_code="en-IN",
                output_audio_codec="linear16", speech_sample_rate=rate)
    async with client.stream("POST", "https://api.sarvam.ai/text-to-speech/stream",
                             headers={"api-subscription-key": secret}, json=body) as response:
        headers = perf_counter()
        if response.status_code != 200:
            return start, headers, [], response.status_code
        async for data in response.aiter_bytes():
            packets.append((perf_counter(), data))
    return start, headers, packets, 200


async def ws_say(voice, text):
    start, packets = perf_counter(), []
    await voice.convert(text)
    await voice.flush()
    async for packet in voice:
        if packet.type == "audio" and packet.data.audio:
            packets.append((perf_counter(), base64.b64decode(packet.data.audio)))
        elif packet.type == "event" and packet.data.event_type == "final":
            return start, packets
        elif packet.type == "error":
            raise RuntimeError("TTS failed")
    raise RuntimeError("TTS disconnected")


async def tts(secret, rounds):
    from sarvamai import AsyncSarvamAI
    sdk = AsyncSarvamAI(api_subscription_key=secret)
    connect = lambda: sdk.text_to_speech_streaming.connect(model="bulbul:v4-flash", send_completion_event="true")
    config = dict(target_language_code="en-IN", speaker=VOICE, output_audio_codec="linear16", speech_sample_rate=RATE)
    rows, used = {}, 0

    def keep(name, row):
        rows.setdefault(name, []).append(row)
        print(json.dumps({"setup": name, **row}), flush=True)

    async with httpx.AsyncClient(timeout=30, limits=httpx.Limits(keepalive_expiry=60)) as pool, connect() as warm:
        await warm.configure(**config)
        await pool.get("https://api.sarvam.ai/")
        for i in range(rounds):
            text = PHRASES[i % len(PHRASES)]

            async def cold_http():
                begin = perf_counter()
                async with httpx.AsyncClient(timeout=30) as client:
                    _, _, packets, status = await http_tts(client, secret, "bulbul:v4-pro", text)
                return describe(begin, packets) if status == 200 else {"http": status}

            async def pooled(model):
                begin, _, packets, status = await http_tts(pool, secret, model, text)
                return describe(begin, packets) if status == 200 else {"http": status}

            async def cold_ws():
                begin = perf_counter()
                async with connect() as voice:
                    await voice.configure(**config)
                    _, packets = await ws_say(voice, text)
                return describe(begin, packets)

            async def warm_ws():
                begin, packets = await ws_say(warm, text)
                return describe(begin, packets)

            setups = [("pro http new", cold_http), ("pro http pooled", lambda: pooled("bulbul:v4-pro")),
                      ("flash http pooled", lambda: pooled("bulbul:v4-flash")),
                      ("flash ws new", cold_ws), ("flash ws reused", warm_ws)]
            # Rotate the order so drift does not favour one setup.
            for name, call in setups[i % 5:] + setups[:i % 5]:
                used += len(text)
                if used > MAX_CHARS:
                    return print("Character cap reached")
                try:
                    keep(name, await call())
                except Exception as exc:
                    keep(name, {"error": type(exc).__name__})
    for name, items in rows.items():
        good = [r for r in items if "play" in r]
        if good:
            print(name, "n", len(good), {k: round(statistics.median(r[k] or 0 for r in good)) for k in good[0]},
                  "max play", max(r["play"] for r in good))
    print("characters", used)


async def question_audio(client, secret, folder):
    """16 kHz questions, generated once and cached outside Git."""
    clips = []
    for i, (lang, text) in enumerate(QUESTIONS):
        path = folder / f"q{i}.pcm"
        if not path.exists():
            _, _, packets, status = await http_tts(client, secret, "bulbul:v4-flash", text, 16000)
            if status != 200:
                raise SystemExit(f"Question audio failed: {status}")
            path.write_bytes(b"".join(p for _, p in packets))
        clips.append(path.read_bytes())
    return clips


async def turn(ws, audio=None, ask=None, lesson=None, quick=False):
    """One question. Stamps are relative to release, or to the click for typed text.

    quick interrupts at the first playable audio, which limits cost and times cancellation.
    """
    extra = {"lesson": lesson} if lesson else {}
    if audio:
        await ws.send(json.dumps({"type": "playground.start", "focus": None, **extra}))
        for i in range(0, len(audio), 1280):
            await ws.send(audio[i:i + 1280])
            await asyncio.sleep(0.04)
        await ws.send("speech_end")
    else:
        await ws.send(json.dumps({"type": "playground.ask", "text": ask, "focus": None, "visible": [], **extra}))
    start, row, packets, server, chars = perf_counter(), {}, [], {}, 0
    segments = []
    async with asyncio.timeout(60):
        async for raw in ws:
            message, now = json.loads(raw), perf_counter()
            kind, data = message["type"], message.get("data")
            row.setdefault(kind, round((now - start) * 1000))
            if kind in ("firstText", "firstPhrase", "httpHeaders", "firstAudio", "voiceReady"):
                server[kind] = data
            elif kind == "text":
                chars += len(data)
                segments.append(len(data))
            elif kind == "audio":
                packets.append((now, base64.b64decode(data)))
                if quick and sum(len(p) for _, p in packets) >= 0.24 * RATE * 2:
                    result = {"stt": row.get("question"), "server": server, "play": round((now - start) * 1000)}
                    await ws.send(json.dumps({"type": "playback.heard", "turn": message["turn"], "ms": 0}))
                    await ws.send("cancel")
                    asked, late = perf_counter(), 0
                    async for raw in ws:
                        late += json.loads(raw)["type"] == "audio"
                        if json.loads(raw)["type"] == "stopped":
                            return {**result, "stopped": round((perf_counter() - asked) * 1000), "inFlight": late}
            elif kind in ("error", "input.retry", "input.empty", "input.error"):
                return {"failed": kind, "at": row[kind]}
            elif kind == "complete":
                number = message["turn"]
                break
    result = {"stt": row.get("question"), "server": server, **describe(start, packets),
              "chars": chars, "segments": segments}
    await ws.send(json.dumps({"type": "playback.done", "turn": number}))
    return result


async def turns(secret, port, folder, gap, lang, chapter, quick, count, attach):
    import websockets
    async with httpx.AsyncClient(timeout=30) as client:
        clips = await question_audio(client, secret, folder)
    server = None if attach else subprocess.Popen([sys.executable, "-m", "uvicorn", "apps.api.main:app", "--host", "127.0.0.1",
                               "--port", str(port), "--log-level", "warning"], cwd=ROOT,
                              env={"INKTERRUPT_REVIEW": "0", **os.environ})
    try:
        async with httpx.AsyncClient() as client:
            for _ in range(60):
                await asyncio.sleep(0.25)
                try:
                    if (await client.get(f"http://127.0.0.1:{port}/api/health")).status_code == 200:
                        break
                except httpx.TransportError:
                    continue
        origin = os.getenv("PROFILE_ORIGIN", "http://127.0.0.1:8765")
        url = f"ws://127.0.0.1:{port}/ws?topic=open&playground=1&pushToTalk=1&level=10&lang={lang}&voice=mohit"
        async with websockets.connect(url, origin=origin, max_size=None) as ws:
            while json.loads(await ws.recv())["type"] != "ready":
                pass
            for i in range(count):
                # A Class 10 chapter step sends lesson context, as the app does.
                lesson = {"chapter": "polynomials", "topic": i % 3, "lines": 2} if chapter else None
                voice = clips[(i - 1) % len(clips)] if i else None
                ask = None if voice else "Explain this step." if chapter else "Plot y = x^2 - 4 and explain its zeroes."
                row = await turn(ws, audio=voice, ask=ask, lesson=lesson, quick=quick)
                print("voice" if voice else "typed", json.dumps(row), flush=True)
                if i < count - 1:
                    await asyncio.sleep(gap)
    finally:
        if server:
            server.terminate()
            server.wait(10)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("what", choices=["tts", "turns"])
    parser.add_argument("--run", action="store_true", required=True)
    parser.add_argument("--rounds", type=int, default=4, choices=range(1, 7))
    parser.add_argument("--port", type=int, default=8791)
    parser.add_argument("--gap", type=float, default=6, help="Idle seconds between turns.")
    parser.add_argument("--lang", choices=["en", "hi", "hinglish"], default="en")
    parser.add_argument("--chapter", action="store_true", help="Send Class 10 chapter context.")
    parser.add_argument("--quick", action="store_true", help="Interrupt each reply at its first playable audio.")
    parser.add_argument("--attach", action="store_true", help="Use the server already on --port.")
    parser.add_argument("--count", type=int, default=4, choices=range(1, 9))
    parser.add_argument("--cache", type=Path, default=ROOT / "docs/private/latency")
    args = parser.parse_args()
    from apps.api.main import key
    secret = key()
    if not secret:
        raise SystemExit("Missing credential")
    args.cache.mkdir(parents=True, exist_ok=True)
    asyncio.run(tts(secret, args.rounds) if args.what == "tts" else turns(
        secret, args.port, args.cache, args.gap, args.lang, args.chapter, args.quick, args.count, args.attach))
