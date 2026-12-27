"""Optional HTTP speech transport for the voice tutor."""
import asyncio
import base64
from contextlib import nullcontext
import logging
import re

import httpx

from .playground import ground_sketch

log = logging.getLogger(__name__)


# Only known delivery cues are removed. Any other < > or [ ] can be maths or units.
_CUES = (r"happy|confused|sad|angry|excited|calm|cheerful|curious|surprised|neutral|whisper(?:s|ing)?|"
         r"laugh(?:s|ing|ter)?|sigh(?:s|ing)?|pauses?|break")
CUE = re.compile(rf"</?(?:{_CUES})\s*/?>|\[/?(?:{_CUES})\]", re.I)
SYMBOLS = {"<=": "less than or equal to", "≤": "less than or equal to", ">=": "greater than or equal to",
           "≥": "greater than or equal to", "<": "less than", ">": "greater than", "->": "to", "=>": "to", "→": "to"}


def speakable(text):
    """Wording for synthesis only. Captions keep the original symbols."""
    text = CUE.sub("", text)
    if not re.search(r"[<>≤≥→\[\]]", text):
        return text
    text = re.sub(r"->|=>|<=|>=|[<>≤≥→]", lambda m: f" {SYMBOLS[m[0]]} ", text)
    text = re.sub(r"[ \t]+", " ", re.sub(r"[\[\]]", " ", text)).strip()
    return re.sub(r" (?=[.,?!।](?:\s|$))", "", text)


def speech_parts(text):
    """Split long lists at word boundaries. Never send half a word to the provider."""
    while len(text) > 500:
        boundary = max((m.start() for m in re.finditer(r"\s+", text[:501])), default=0)
        if not boundary:
            raise ValueError("No safe speech boundary")
        yield text[:boundary]
        text = text[boundary:].lstrip()
    if text:
        yield text


async def _batches(phrases):
    """A visual starts a new speech segment. Join only ready phrases on the same side."""
    pending = []
    opening = True
    while True:
        item = await phrases.get()
        if item is None:
            return
        if isinstance(item, dict):
            pending.append(item)
            continue
        parts = [item]
        boundary = None
        # Start a substantive opening sentence immediately. The second worker can
        # synthesize the rest in parallel. Keep very short fragments together.
        while len(parts) < 4 and not phrases.empty() and (not opening or sum(map(len, parts)) < 32):
            item = phrases.get_nowait()
            if item is None or isinstance(item, dict):
                boundary = item
                break
            parts.append(item)
        text = CUE.sub("", " ".join(parts)).strip()
        if text and speakable(text):
            opening = False
            yield text, pending
            pending = []
        if item is None:
            return
        if boundary:
            pending.append(boundary)


async def _synthesize(client, secret, model, speaker, upbeat, text, output, language="hi-IN"):
    for part in speech_parts(speakable(text)):
        spoken = f"<happy>{part}</happy>" if upbeat and len(part) <= 485 else part
        payload = dict(model=model, text=spoken, speaker=speaker, language_code=language,
                       output_audio_codec="linear16", speech_sample_rate=24000)
        async with client.stream("POST", "https://api.sarvam.ai/text-to-speech/stream",
                                 headers={"api-subscription-key": secret}, json=payload) as response:
            response.raise_for_status()
            if response.headers.get("content-type", "").split(";")[0] != "audio/pcm":
                raise ValueError("Expected PCM")
            warnings = response.headers.get("x-tts-warnings")
            if warnings and warnings != "[]":
                log.warning("Speech warning for request %s: %.300s",
                            response.headers.get("x-request-id", "unknown"), warnings)
            await output.put("httpHeaders")
            received = False
            carry = b""
            async for data in response.aiter_bytes():
                data = carry + data
                size = len(data) & ~1
                carry = data[size:]
                if size:
                    received = True
                    await output.put(data[:size])
            if not received or carry:
                raise ValueError("Empty or truncated PCM")


async def stream_reply(phrases, send, mark, secret, model, speaker, *, transport=None, upbeat=False, language="hi-IN", pool=None):
    """Overlap one future segment with the current request. Only the reader sends audio.

    pool is the session's open client. It stays open for the next reply.
    """
    first = True
    batches = _batches(phrases)
    async with nullcontext(pool) if pool else httpx.AsyncClient(timeout=90, transport=transport) as client:
        async def prepare():
            batch = await anext(batches, None)
            if batch is None:
                return None
            text, cues = batch
            packets = asyncio.Queue(maxsize=12)

            async def produce():
                try:
                    await _synthesize(client, secret, model, speaker, upbeat, text, packets, language)
                except Exception as exc:
                    await packets.put(exc)
                else:
                    await packets.put(None)

            return text, cues, packets, asyncio.create_task(produce())

        current = await prepare()
        while current is not None:
            text, cues, packets, worker = current
            ahead = asyncio.create_task(prepare())
            try:
                for cue in cues:
                    await send("playground.cue", ground_sketch(cue, text))
                await send("text", text if first else " " + text)
                if first:
                    await mark("firstPhrase")
                while (packet := await packets.get()) is not None:
                    if isinstance(packet, Exception):
                        raise packet
                    if packet == "httpHeaders":
                        if first:
                            await mark("httpHeaders")
                        continue
                    if first:
                        await mark("firstAudio")
                        first = False
                    await send("audio", base64.b64encode(packet).decode())
                await worker
                current = await ahead
            except BaseException:
                ahead.cancel()
                worker.cancel()
                future, _ = await asyncio.gather(ahead, worker, return_exceptions=True)
                if isinstance(future, tuple):
                    future[-1].cancel()
                    await asyncio.gather(future[-1], return_exceptions=True)
                raise
    if first:
        raise ValueError("Empty reply")
    await send("complete", True)
