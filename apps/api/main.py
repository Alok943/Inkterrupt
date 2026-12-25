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

from .drawing import Drawing, drawing_step
from .http_voice import stream_reply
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


SEGMENTS = {f"graph.segment.{i}": name for i, name in enumerate(("OA", "AB", "BC"))}
STEPS = ("reading-graphs", "distance", "at-rest", "practice")


def asks_purpose(question):
    text = question.casefold()
    return bool(
        re.search(r"motion|मोशन|गति|चाल", text)
        and (re.search(r"purpose|importance|useful|real.life|applications?|फ़?ायदा|काम आता|ज़रूरी|जरूरी|महत्व", text)
             or (re.search(r"why|क्यों|क्यूँ|ky[ou]+n?", text)
                 and re.search(r"study|learn|need|पढ़|पढ़|पढ|सीख|padh|padht|important", text)))
    )


def guided_step(params):
    times = params.getlist("at")
    guesses = params.getlist("prediction")
    answers = params.getlist("answer")
    if not times and not guesses and not answers:
        return None
    if len(times) != 1 or not re.fullmatch(r"[0-9]{1,3}", times[0]) or len(guesses) > 1:
        raise ValueError
    t = int(times[0]) / 10
    guess = guesses[0] if guesses else None
    if t > 40 or (guesses and (t < 20 or guess not in ("Rises", "Falls", "Stays flat"))) or (t > 20 and not guesses):
        raise ValueError
    if answers and (t != 40 or len(answers) != 1 or answers[0] not in ("0", "3", "12")):
        raise ValueError
    return t, guess, int(answers[0]) if answers else None


def tutor_prompt(step, selected, question=""):
    if isinstance(step, (tuple, Drawing)):
        style = (
            "Teach Class 9 motion in warm spoken Hinglish using Devanagari Hindi. "
            "Answer the actual question directly in one or two short sentences. "
            "Under 25 words. No filler, automatic praise, labels or markdown. "
        )
        if asks_purpose(question):
            return style + (
                "Start with a vivid everyday example. Why study motion? Imagine predicting "
                "a bus arrival from speed and distance. Explain why that helps in simple spoken Hinglish."
            )
        if isinstance(step, Drawing):
            return step.prompt(question)
        t, guess, choice = step
        task = "Do not predict what happens next."
        if t == 20 and not guess:
            task = "The cyclist will wait 20 seconds. Ask about wheel motion. Do not reveal the line direction or speed."
        elif guess:
            slope = {"Falls": "negative", "Rises": "positive", "Stays flat": "zero"}[guess]
            task = (
                f"Predicted graph slope (hypothesis only): {slope}. "
                "Actual: साइकिल बीस सेकंड पर लाल बत्ती के कारण रुकी। अतिरिक्त दूरी शून्य है, कुल दूरी साठ मीटर है।"
            )
            if t == 40:
                task += (
                    " Second cyclist: 90 to 120 metres in 10 seconds. "
                    "If which cyclist is genuinely ambiguous, ask first or second. "
                )
                if choice is None:
                    task += "Hint without giving the speed or final calculation."
                else:
                    feedback = {
                        0: "Only the first cyclist stopped. The second travelled another 30 metres.",
                        3: "Correct. Explain why using the change in distance works.",
                        12: "120 is the final reading. Subtract the initial 90 before dividing.",
                    }
                    task += (
                        f"Student chose {choice} m/s for the second cyclist. {feedback[choice]} "
                        "Feedback already visible: 30 metres in 10 seconds gives 3 m/s."
                    )
        return (
            style + "For general science questions, explain the concept with a relevant everyday example. "
            "Use this optional board context ONLY for questions about the ride, graph or exercise. "
            f"First cyclist: clock {t:g} s, cumulative distance {min(t*3, 60):g} m, starting at zero. " + task
        )
    return (
        "Teach Class 9 Science in friendly spoken Hinglish. Use Devanagari for Hindi, "
        "no markdown. Give one short hint and one question, under 25 words. No headings, greetings or labels. "
        "Distance-time graph (seconds, metres): O(0,0), A(20,60), B(40,60), C(60,120). "
        "OA and BC both have speed 3 metres per second. AB is horizontal (समतल), never call it just straight or सीधी. During AB distance stays "
        "60 metres for 20 seconds, so speed is zero. During AB the additional distance is zero. Explicitly distinguish total from additional distance. "
        "For practice ask for a calculation without giving the result. "
        "If the reference is ambiguous ask which segment. "
        f"Step: {step}. Selected segment: {SEGMENTS.get(selected, 'none')}."
    )


def spoken_phrase(text):
    return re.sub(r"(?i)(?:^|(?<=\s))(?:hint|question|संकेत|सवाल|प्रश्न)\s*[:：]\s*", "", text).strip()


def protect_answer(step, text):
    """Reduce common spoilers. Only gate unanswered checkpoints."""
    t, guess, choice = step
    if t == 20 and not guess and re.search(
        r"horizontal|flat|level line|सपाट|समतल|क्षैतिज|एक ही ऊँचाई|स्थिर|नहीं बढ़|नहीं बदले|"
        r"stays? (?:the )?same|constant|zero|शून्य|जीरो|ज़ीरो|(?<!\d)0(?!\d)", text, re.I
    ):
        return "पहियों पर ध्यान दो। जब वे रुकते हैं, तो क्या साइकिल और दूरी तय करती है?"
    if t == 40 and choice is None and re.search(
        r"(?<![\d.])[3३](?!\d)|\bthree\b|तीन|\bteen\b|30\s*[/÷]\s*10", text, re.I
    ):
        return "दूसरी साइकिल की शुरुआती reading को अंतिम reading से घटाओ। अब इस दूरी को समय से कैसे जोड़ोगे?"
    return text


async def answer(client, question, send, *, step="reading-graphs", selected=None, speaker=None, history=()):
    start = perf_counter()

    async def mark(name):
        await send(name, round((perf_counter() - start) * 1000))

    async def generate(queue):
        if isinstance(step, Drawing) and not asks_purpose(question):
            await send("drawFocus", step.focus(question))
        stream = await client.chat.completions_v2(
            model="sarvam-105b-conversations", stream=True, max_tokens=120,
            messages=[
                {"role": "system", "content": tutor_prompt(step, selected, question)},
                *history,
                {"role": "user", "content": question},
            ],
        )
        # Check the complete guided reply before either captions or synthesis.
        gated = isinstance(step, tuple) and (
            (step[0] == 20 and not step[1]) or (step[0] == 40 and step[2] is None)
        )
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
            if isinstance(step, (tuple, Drawing)):
                # Provider chunks may contain several sentences or split a decimal.
                sentences = list(re.finditer(r"[।?!]+|\.(?!\d)(?=\s)", phrase))
                if len(sentences) >= 2:
                    phrase = phrase[:sentences[1].end()]
                    break
                if sentences and len(phrase[:sentences[0].end()].split()) >= 24:
                    phrase = phrase[:sentences[0].end()]
                    break
            elif phrase.rstrip().endswith((".", "?", "!", "।")):
                if cleaned := spoken_phrase(phrase):
                    await queue.put(cleaned)
                phrase = ""
        if first:
            raise RuntimeError("Empty model response")
        if cleaned := spoken_phrase(phrase):
            await queue.put(protect_answer(step, cleaned) if gated else cleaned)
        await queue.put(None)

    async with asyncio.TaskGroup() as tasks:
        phrases = asyncio.Queue()
        tasks.create_task(generate(phrases))
        expressive = isinstance(step, (tuple, Drawing)) and asks_purpose(question)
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
                    await voice.convert(phrase)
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


async def session(ws, client, stt, step="reading-graphs", revision=1, speaker=None):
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
                    if isinstance(step, Drawing) or not (isinstance(message, dict) and message.get("type") == "board.select"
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
        step = drawing_step(ws.query_params) or guided_step(ws.query_params) or step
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
            await session(ws, client, stt, step, int(raw_revision), speaker)
    except Exception:
        if ws.client_state.name == "CONNECTED":
            await ws.close(code=1011)


dist = Path(__file__).resolve().parents[1] / "web/dist"
if dist.is_dir():
    app.mount("/", StaticFiles(directory=dist, html=True))
