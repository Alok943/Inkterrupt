"""Run python -m tools.cache_lesson_voice from the repository before building the SPA.
Only the validated teaching sentences are sent. No exercises, keys or transcripts.
"""
import asyncio
import hashlib
import json
import wave
from pathlib import Path

import httpx

from apps.api import curated, main
from apps.api.http_voice import _synthesize

CACHE = Path(__file__).resolve().parents[1] / "apps/web/public/class10/sarvam"


async def cache(client, folder, text, locale, model, speaker, secret):
    identity = json.dumps([model, speaker, locale, text, 24000], ensure_ascii=False)
    path = folder / (hashlib.sha256(identity.encode()).hexdigest()[:24] + ".wav")
    if not path.exists():
        output = asyncio.Queue()
        await _synthesize(client, secret, model, speaker, False, text, output, locale)
        pcm = bytearray()
        while not output.empty():
            item = output.get_nowait()
            if isinstance(item, bytes):
                pcm.extend(item)
        if len(pcm) < 4800 or len(pcm) % 2 or not any(pcm):
            raise ValueError("Invalid audio")
        tmp = path.with_suffix(".tmp")
        with wave.open(str(tmp), "wb") as out:
            out.setparams((1, 2, 24000, 0, "NONE", ""))
            out.writeframes(pcm)
        tmp.replace(path)
    with wave.open(str(path)) as clip:
        assert clip.getparams()[:3] == (1, 2, 24000)
        assert len(clip.readframes(clip.getnframes())) == 2 * clip.getnframes()
        print(path.name, round(clip.getnframes()/24000, 2), flush=True)
    return path.name


def scripts(chapter):
    for code in curated.PILOTS:
        yield code, curated.load_lesson(code)["steps"]
    if chapter:
        from apps.api.sequence import load
        for t in load():
            if t["order"] != 4:
                yield f"POL-T{t['order']}", [dict(id=str(i+1),speech=s["speech"])
                                            for i,s in enumerate(t["steps"])]


async def generate(chapter=False):
    model, secret = main.http_model(True), main.key()
    voice = next(iter(main.VOICES))
    if not model or not secret:
        raise SystemExit("Configure timed Sarvam speech and credentials first")
    CACHE.mkdir(parents=True, exist_ok=True)
    async with httpx.AsyncClient(timeout=60) as client:
        for code, steps in scripts(chapter):
            tracks = {}
            for language, (_, _, locale) in main.SPEECH.items():
                print(code, language, voice, model, flush=True)
                tracks[language] = [
                    dict(id=s["id"], text=s["speech"][language],
                         file=await cache(client, CACHE, s["speech"][language], locale,
                                          model, main.VOICES[voice], secret))
                    for s in steps
                ]
            tmp = CACHE / (code + ".tmp")
            tmp.write_text(json.dumps(dict(voice=voice, tracks=tracks), ensure_ascii=False), encoding="utf8")
            tmp.replace(CACHE / (code + ".json"))


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--chapter", action="store_true", help="Include reviewed Polynomials teaching steps")
    asyncio.run(generate(parser.parse_args().chapter))
