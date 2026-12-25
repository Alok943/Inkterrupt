"""Optional HTTP speech transport for the local motion lab."""
import base64
import logging
import re

import httpx

log = logging.getLogger(__name__)


async def stream_reply(phrases, send, mark, secret, model, speaker, *, transport=None, upbeat=False):
    # One request keeps the hint and question together without inter-clip pauses.
    parts = []
    while (part := await phrases.get()) is not None:
        parts.append(part)
    text = re.sub(r"<[^>]*>|\[[^\]]*\]", "", " ".join(parts)).strip()
    # Only server-selected styles reach synthesis. Keep captions plain.
    spoken = f"<happy>{text}</happy>" if upbeat and len(text) <= 485 else text
    if not text or len(spoken) > 500:
        raise ValueError("Invalid spoken reply length")
    payload = dict(model=model, text=spoken, speaker=speaker, language_code="hi-IN",
                   output_audio_codec="linear16", speech_sample_rate=24000)
    await send("text", text)
    async with httpx.AsyncClient(timeout=90, transport=transport) as client:
        await mark("firstPhrase")
        async with client.stream("POST", "https://api.sarvam.ai/text-to-speech/stream",
                                 headers={"api-subscription-key": secret}, json=payload) as response:
            response.raise_for_status()
            if response.headers.get("content-type", "").split(";")[0] != "audio/pcm":
                raise ValueError("Expected PCM")
            warnings = response.headers.get("x-tts-warnings")
            if warnings and warnings != "[]":
                log.warning("Speech warning for request %s: %.300s",
                            response.headers.get("x-request-id", "unknown"), warnings)
            await mark("httpHeaders")
            first = True
            carry = b""
            async for data in response.aiter_bytes():
                data = carry + data
                size = len(data) & ~1
                carry = data[size:]
                if size:
                    if first:
                        await mark("firstAudio")
                        first = False
                    await send("audio", base64.b64encode(data[:size]).decode())
            if first or carry:
                raise ValueError("Empty or truncated PCM")
    await send("complete", True)
