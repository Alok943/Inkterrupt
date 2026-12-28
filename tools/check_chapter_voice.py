"""Offline verification of all locally authored clips. No synthesis or provider calls."""
import json
import re
import wave

from .cache_lesson_voice import CACHE, scripts


def check():
    count = 0
    for code, steps in scripts(True):
        manifest = json.loads((CACHE / f"{code}.json").read_text(encoding="utf8"))
        assert manifest["voice"] == "mohit", code
        for lang in ("en", "hi", "hinglish"):
            for step, clip in zip(steps, manifest["tracks"][lang], strict=True):
                assert (clip["id"], clip["text"]) == (step["id"], step["speech"][lang]), (code, lang, step["id"])
                assert re.fullmatch(r"[0-9a-f]{24}[.]wav", clip["file"])
                with wave.open(str(CACHE / clip["file"]), "rb") as audio:
                    assert audio.getparams()[:3] == (1, 2, 24000)
                    frames = audio.getnframes()
                    pcm = audio.readframes(frames)
                    assert len(pcm) == frames * 2 >= 4800 and any(pcm), (code, lang, step["id"])
                count += 1
    print(f"{count} matched clips across English, Hindi and Hinglish")


if __name__ == "__main__":
    check()
