"""Local Phase 0 transport. Each socket owns one cancellable voice session."""
import asyncio
import base64
import json
import os
import re
from pathlib import Path
from time import perf_counter

from fastapi import FastAPI, WebSocket
from fastapi.staticfiles import StaticFiles
from sarvamai import AsyncSarvamAI
from sarvamai.types.realtime_audio_input import RealtimeAudioInput

from .motion import (Drawing, SEGMENTS, STEPS, board_question, drawing_step,
                     guided_step, protect_answer, unanswered)
from .tutor import asks_purpose, extended, options, tutor_prompt
from .http_voice import speech_parts, stream_reply
from .turn_memory import TurnMemory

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


# Only these public IDs are selectable. Keep provider IDs on the server.
VOICES = {
    "mohit": "mohit_hi_conversational",
    "kalpit": "kalpit_en_edtech",
    "ishita": "ishita_hi_edtech",
    "ritu": "ritu_hi_edtech",
}


@app.get("/api/voices")
async def voices():
    return list(VOICES)


def spoken_phrase(text):
    return re.sub(r"(?i)(?:^|(?<=\s))(?:hint|question|संकेत|सवाल|प्रश्न)\s*[:：]\s*", "", text).strip()


async def answer(client, question, send, *, step="reading-graphs", selected=None, speaker=None, history=(), level=None):
    start = perf_counter()

    async def mark(name):
        await send(name, round((perf_counter() - start) * 1000))

    async def generate(queue):
        if isinstance(step, Drawing) and not asks_purpose(question) and board_question(question, history):
            await send("drawFocus", step.focus(question))
        detailed = extended(question)
        stream = await client.chat.completions_v2(
            model="sarvam-105b-conversations", stream=True, max_tokens=384 if detailed else 160,
            messages=[
                {"role": "system", "content": tutor_prompt(step, selected, question, level=level, history=history)},
                *history,
                {"role": "user", "content": question},
            ],
        )
        gated = unanswered(step)
        # Preserve streaming in the lab. Hold checkpoints and lists until they are complete.
        buffered = detailed or isinstance(step, (tuple, Drawing))
        spoken = 0
        phrase = ""
        first = True
        async for chunk in stream:
            if not chunk.choices:
                continue
            token = chunk.choices[0].delta.content or ""
            if not token:
                continue
            if first:
                await mark("firstText")
                first = False
            phrase += token
            if detailed:
                continue
            if buffered:
                # Provider chunks may contain several sentences or split a decimal.
                sentences = list(re.finditer(r"[।?!]+|\.(?!\d)(?=\s)", phrase))
                if len(sentences) >= 2:
                    phrase = phrase[:sentences[1].end()]
                    break
                if sentences and len(phrase[:sentences[0].end()].split()) >= 24:
                    phrase = phrase[:sentences[0].end()]
                    break
            else:
                # A provider may return two or more sentences in a single chunk.
                ends = list(re.finditer(r"[।?!]+|\.(?=\s|$)", phrase))
                if len(ends) >= 2 - spoken:
                    phrase = phrase[:ends[1 - spoken].end()]
                    break
                if not phrase.rstrip().endswith((".", "?", "!", "।")):
                    continue
                if cleaned := spoken_phrase(phrase):
                    await queue.put(cleaned)
                    spoken += 1
                phrase = ""
        if first:
            raise RuntimeError("Empty model response")
        if cleaned := spoken_phrase(phrase):
            await queue.put(protect_answer(step, cleaned, question, history) if gated else cleaned)
        await queue.put(None)

    async with asyncio.TaskGroup() as tasks:
        phrases = asyncio.Queue()
        tasks.create_task(generate(phrases))
        expressive = asks_purpose(question)
        expressive_model = os.getenv("INKTERRUPT_EXPRESSIVE_MODEL") if expressive else None
        if model := expressive_model or os.getenv("INKTERRUPT_HTTP_TTS_MODEL"):
            await stream_reply(phrases, send, mark, key(), model,
                               speaker or os.getenv("INKTERRUPT_SPEAKER", "shruti_hi_edtech"),
                               upbeat=bool(expressive_model))
            return
        async with client.text_to_speech_streaming.connect(
            model="bulbul:v4-flash", send_completion_event="true"
        ) as voice:
            await voice.configure(target_language_code="hi-IN", speaker=speaker or os.getenv("INKTERRUPT_SPEAKER", "shubh_hi_ecomm"),
                                  output_audio_codec="linear16", speech_sample_rate=24000)
            await mark("voiceReady")

            async def speak():
                initial = True
                while (phrase := await phrases.get()) is not None:
                    if initial:
                        await mark("firstPhrase")
                        initial = False
                    await send("text", phrase + " ")
                    for part in speech_parts(phrase):
                        await voice.convert(part)
                if initial:
                    raise RuntimeError("No speakable text")
                await voice.flush()

            async with asyncio.TaskGroup() as group:
                group.create_task(speak())
                first = True
                async for packet in voice:
                    if packet.type == "audio" and packet.data.audio:
                        if first:
                            await mark("firstAudio")
                            first = False
                        await send("audio", packet.data.audio)
                    elif packet.type == "event" and packet.data.event_type == "final":
                        if first:
                            raise RuntimeError("Empty voice response")
                        await send("complete", True)
                        return
                    elif packet.type == "error":
                        raise RuntimeError("TTS failed")
                raise RuntimeError("TTS disconnected")


async def session(ws, client, stt, step="reading-graphs", revision=1, speaker=None, *, level=None):
    selected = None
    turn = 0
    current = None
    lock = asyncio.Lock()
    memory = TurnMemory()
    complete_turn = None
    # A pause can split one question into two finals. Hold the unanswered part briefly.
    hold_seconds, hold_chars = 4, 500
    held = None

    def release(number):
        nonlocal held
        if held and held["turn"] == number:
            held = None

    async def emit(kind, data="", expected=None):
        async with lock:
            if expected is None or expected == turn:
                await ws.send_json({"type": kind, "turn": turn, "data": data})
                return True
        return False

    async def respond(text, number, target):
        audio_sent = False

        async def send(kind, value):
            nonlocal complete_turn, audio_sent
            if not await emit(kind, value, number) or number != turn:
                return
            if kind == "audio":
                audio_sent = True
                release(number)
            elif kind == "text":
                memory.append(number, value)
            elif kind == "complete" and audio_sent:
                complete_turn = number
            elif kind == "error":
                memory.cancel(number)
        try:
            async with asyncio.timeout(95 if os.getenv("INKTERRUPT_HTTP_TTS_MODEL") else 30):
                history = memory.messages()
                await answer(client, text, send, step=step, selected=target, speaker=speaker,
                             **({"level": level} if level else {}),
                             **({"history": history} if history else {}))
        except Exception:
            if number == turn:
                release(number)
            await send("error", "Reply failed. Check model access, voice settings and quota.")

    async def receive():
        nonlocal turn, current, selected, held
        while True:
            event = await ws.receive()
            if event["type"] == "websocket.disconnect":
                return
            if control := event.get("text"):
                if control == "cancel":
                    held = None
                elif control != "interrupt":
                    try:
                        message = json.loads(control)
                    except ValueError:
                        message = None
                    if isinstance(message, dict) and message.get("type") == "playback.done":
                        ack = message.get("turn")
                        if type(ack) is int and ack == turn == complete_turn:
                            memory.complete(turn)
                        continue
                    if step is None or isinstance(step, Drawing) or not (isinstance(message, dict) and message.get("type") == "board.select"
                            and type(message.get("board_revision")) is int
                            and message["board_revision"] == revision
                            and isinstance(message.get("selected_id"), str)
                            and message["selected_id"] in SEGMENTS):
                        await emit("invalidSelection")
                        continue
                    memory.clear()
                    selected = message["selected_id"]
                    held = None
                elif held:
                    # Speech interrupts a pending question once. A repeat is a deliberate cancel.
                    if held["interrupted"]:
                        held = None
                    else:
                        held["interrupted"] = True
                memory.cancel(turn)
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
        nonlocal turn, current, held
        async for event in stt:
            now = perf_counter()
            if held and now >= held["until"]:
                held = None
            if event.event == "transcript.partial":
                if held and event.text.strip():
                    held["until"] = now + hold_seconds
                await emit("partial", event.text)
            elif event.event == "transcript.final" and event.text.strip():
                question = event.text
                if held and len(held["text"]) + 1 + len(question) <= hold_chars:
                    question = held["text"].strip() + " " + question.strip()
                turn += 1
                if current:
                    current.cancel()
                number = turn
                held = None
                if len(question) <= hold_chars:
                    held = {"turn": number, "text": question, "until": now + hold_seconds, "interrupted": False}
                memory.begin(number, question)
                await emit("question", question, number)
                if number == turn:
                    current = group.create_task(respond(question, number, selected))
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
    try:
        topic, level = options(ws.query_params)
    except ValueError:
        await ws.close(code=1008)
        return
    if ws.query_params.get("mode") == "probe":
        await ws.send_json({"type": "ready"})
        await ws.close()
        return
    # Each lesson change opens a fresh socket so pending STT finals cannot cross steps.
    step = ws.query_params.get("step", "reading-graphs")
    voice_ids = ws.query_params.getlist("voice")
    if voice_ids and (len(voice_ids) != 1 or voice_ids[0] not in VOICES):
        await ws.close(code=1008)
        return
    speaker = VOICES[voice_ids[0]] if voice_ids else None
    raw_revision = ws.query_params.get("revision", "1")
    if (step not in STEPS or not raw_revision.isascii() or not raw_revision.isdecimal()
            or len(raw_revision) > 9 or int(raw_revision) < 1):
        await ws.close(code=1008)
        return
    try:
        # A topic is immutable for a socket. Opening another creates fresh TurnMemory.
        step = None if topic == "open" else drawing_step(ws.query_params) or guided_step(ws.query_params) or step
    except ValueError:
        await ws.close(code=1008)
        return
    secret = key()
    if not secret:
        await ws.close(code=4401)
        return
    client = AsyncSarvamAI(api_subscription_key=secret)
    try:
        async with client.speech_to_text_realtime_streaming.connect(
            language_code="hi-IN", model="saaras:v4", mode="codemix", stream_type="fast",
            endpointing="vad", silence_duration_ms="350",
            encoding="linear16", sample_rate="16000",
        ) as stt:
            await session(ws, client, stt, step, int(raw_revision), speaker, **({"level": level} if level else {}))
    except Exception:
        if ws.client_state.name == "CONNECTED":
            await ws.close(code=1011)


dist = Path(__file__).resolve().parents[1] / "web/dist"
if dist.is_dir():
    app.mount("/", StaticFiles(directory=dist, html=True))
