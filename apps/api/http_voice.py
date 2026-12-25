"""Optional HTTP speech transport for the voice tutor."""
import base64
import logging
import re

import httpx

log = logging.getLogger(__name__)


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


async def stream_reply(phrases, send, mark, secret, model, speaker, *, transport=None, upbeat=False):
    # Keep short answers in one request, with one caption and one completion per turn.
    parts = []
    while (part := await phrases.get()) is not None:
        parts.append(part)
    text = re.sub(r"<[^>]*>|\[[^\]]*\]", "", " ".join(parts)).strip()
    chunks = list(speech_parts(text))
    if not chunks:
        raise ValueError("Empty reply")
    first = True
    await send("text", text)
    async with httpx.AsyncClient(timeout=90, transport=transport) as client:
        await mark("firstPhrase")
        for part in chunks:
            spoken = f"<happy>{part}</happy>" if upbeat and len(part) <= 485 else part
            payload = dict(model=model, text=spoken, speaker=speaker, language_code="hi-IN",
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
                if first:
                    await mark("httpHeaders")
                received = False
                carry = b""
                async for data in response.aiter_bytes():
                    data = carry + data
                    size = len(data) & ~1
                    carry = data[size:]
                    if size:
                        received = True
                        if first:
                            await mark("firstAudio")
                            first = False
                        await send("audio", base64.b64encode(data[:size]).decode())
                if not received or carry:
                    raise ValueError("Empty or truncated PCM")
    await send("complete", True)
