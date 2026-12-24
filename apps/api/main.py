"""Local Phase 0 transport. Each socket owns one cancellable voice session."""
import asyncio
import base64
import os
from pathlib import Path
from time import perf_counter

from fastapi import FastAPI, WebSocket
from fastapi.staticfiles import StaticFiles
from sarvamai import AsyncSarvamAI
from sarvamai.types.realtime_audio_input import RealtimeAudioInput

app = FastAPI()


def key():
    if value := os.getenv("SARVAM_API_KEY"):
        return value.strip()
    try:
        lines = (Path.home() / ".sarvam/credentials").read_text("utf-8-sig").splitlines()
    except FileNotFoundError:
        return ""
    for line in lines:
        name, _, value = line.partition("=")
        if name.strip() == "api_key":
            return value.strip()
    return ""


@app.get("/api/health")
async def health():
    return {"keyPresent": bool(key())}


async def answer(client, question, send):
    start = perf_counter()
    async with client.text_to_speech_streaming.connect(
        model="bulbul:v4-flash", send_completion_event="true"
    ) as voice:
        await voice.configure(target_language_code="hi-IN", speaker="shubh_hi_ecomm",
                              output_audio_codec="linear16", speech_sample_rate=24000)
        stream = await client.chat.completions_v2(
            model="sarvam-105b-conversations", stream=True, max_tokens=120,
            messages=[
                {"role": "system", "content": "Tutor binary search in conversational Hinglish. Use Hindi script for Hindi. Give one brief spoken hint, then ask a question. No markdown."},
                {"role": "user", "content": question},
            ],
        )

        async def speak():
            phrase = ""
            async for chunk in stream:
                if not chunk.choices:
                    continue
                token = chunk.choices[0].delta.content or ""
                if not token:
                    continue
                await send("text", token)
                phrase += token
                if phrase.rstrip().endswith((".", "?", "!", "।")):
                    await voice.convert(phrase)
                    phrase = ""
            if phrase.strip():
                await voice.convert(phrase)
            await voice.flush()

        async with asyncio.TaskGroup() as group:
            group.create_task(speak())
            first = True
            async for packet in voice:
                if packet.type == "audio":
                    if first:
                        await send("firstAudio", round((perf_counter() - start) * 1000))
                        first = False
                    await send("audio", packet.data.audio)
                elif packet.type == "event" and packet.data.event_type == "final":
                    return
                elif packet.type == "error":
                    raise RuntimeError("TTS failed")
            raise RuntimeError("TTS disconnected")


async def session(ws, client, stt):
    turn = 0
    current = None
    lock = asyncio.Lock()

    async def emit(kind, data="", expected=None):
        async with lock:
            if expected is None or expected == turn:
                await ws.send_json({"type": kind, "turn": turn, "data": data})

    async def respond(text, number):
        async def send(kind, value):
            await emit(kind, value, number)
        try:
            async with asyncio.timeout(30):
                await answer(client, text, send)
        except Exception:
            await send("error", "Reply failed. Check model access, voice settings and quota.")

    async def receive():
        nonlocal turn, current
        while True:
            event = await ws.receive()
            if event["type"] == "websocket.disconnect":
                return
            if event.get("text") == "interrupt":
                turn += 1
                if current:
                    current.cancel()
                await emit("stopped")
            elif data := event.get("bytes"):
                if len(data) > 8192:
                    return
                await stt.send_realtime_audio_input(
                    RealtimeAudioInput(audio=base64.b64encode(data).decode())
                )

    async def listen():
        nonlocal turn, current
        async for event in stt:
            if event.event == "transcript.partial":
                await emit("partial", event.text)
            elif event.event == "transcript.final" and event.text.strip():
                turn += 1
                if current:
                    current.cancel()
                number = turn
                await emit("question", event.text, number)
                if number == turn:
                    current = group.create_task(respond(event.text, number))
            elif event.event == "error":
                raise RuntimeError("STT failed")

    await emit("ready")
    async with asyncio.TaskGroup() as group:
        tasks = [group.create_task(receive()), group.create_task(listen())]
        await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
        for task in tasks:
            task.cancel()
        if current:
            current.cancel()


@app.websocket("/ws")
async def websocket(ws: WebSocket):
    if ws.headers.get("origin") not in ("http://127.0.0.1:8765", "http://localhost:8765"):
        await ws.close(code=1008)
        return
    await ws.accept()
    if ws.query_params.get("mode") == "probe":
        await ws.send_json({"type": "ready"})
        await ws.close()
        return
    secret = key()
    if not secret:
        await ws.close(code=4401)
        return
    client = AsyncSarvamAI(api_subscription_key=secret)
    try:
        async with client.speech_to_text_realtime_streaming.connect(
            language_code="hi-IN", model="saaras:v4", mode="codemix",
            encoding="linear16", sample_rate="16000",
        ) as stt:
            await session(ws, client, stt)
    except Exception:
        if ws.client_state.name == "CONNECTED":
            await ws.close(code=1011)


dist = Path(__file__).resolve().parents[1] / "web/dist"
if dist.is_dir():
    app.mount("/", StaticFiles(directory=dist, html=True))
