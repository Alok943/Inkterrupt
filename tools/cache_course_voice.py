"""Hinglish narration for the topic lessons.

    python -m tools.cache_course_voice              dry run: counts clips, spends nothing
    python -m tools.cache_course_voice --generate   PAID Sarvam requests for missing clips only
    python -m tools.cache_course_voice --topic 3    topic 3 alone (repeat --topic for more)
    python -m tools.cache_course_voice --check      verifies the finished clips offline

Clips are named by a hash of model, voice, language and sentence, the same way as the
chapter cache, so a sentence already spoken there is copied instead of bought again.
A rerun skips every clip on disk. Nothing is retried automatically.
Without --topic only topics 1 and 2 are covered. A later topic is bought only when named.

To fix a mispronounced word, add the sentence and a respelling for the voice to
POL-course-pronunciation.json beside the lesson pack. The caption stays as written, the old
clip keeps playing until the new one exists, and only that sentence is bought.
"""
import argparse
import asyncio
import hashlib
import json
import os
import shutil
import wave
from pathlib import Path

from apps.api import course

# What a run covers when no topic is named, so one command never buys the whole chapter.
DEFAULT = (1, 2)
MODEL, VOICE, LOCALE, RATE = "bulbul:v4-pro", "mohit", "hi-IN", 24000
CHAPTER_CACHE = Path(__file__).resolve().parents[1] / "apps/web/public/class10/sarvam"
# Sentence as captioned -> the same sentence as the voice should read it.
FIXES = course.PACK.with_name("POL-course-pronunciation.json")
# Refuse to spend far beyond the reviewed script, for example after an accidental paste.
LIMIT = 14000


def speaker():
    from apps.api import main
    return main.VOICES[VOICE]


def name(text, voice_id):
    identity = json.dumps([MODEL, voice_id, LOCALE, text, RATE], ensure_ascii=False)
    return hashlib.sha256(identity.encode()).hexdigest()[:24] + ".wav"


def seconds(path):
    """Duration of a sound clip, or None for a missing or broken file."""
    try:
        with wave.open(str(path), "rb") as clip:
            if clip.getparams()[:3] != (1, 2, RATE):
                return None
            frames = clip.getnframes()
            pcm = clip.readframes(frames)
    except (OSError, EOFError, wave.Error):
        return None
    if len(pcm) != frames * 2 or len(pcm) < 4800 or not any(pcm):
        return None
    return round(frames / RATE, 2)


def fixes(topics):
    try:
        found = json.loads(FIXES.read_text(encoding="utf-8-sig"))
    except FileNotFoundError:
        return {}
    known = {text for topic in topics for text in course.spoken(topic)}
    for text, speech in found.items():
        if text not in known or not speech.strip() or len(speech) > 400:
            raise SystemExit(f"Pronunciation fix does not match a lesson sentence: {text[:60]}")
    return found


def plan(numbers=None):
    """Each unique sentence with its file and where it can come from. None means every topic."""
    topics = course.read()
    course.check_pack(topics)
    known = [t["n"] for t in topics]
    numbers = known if numbers is None else numbers
    if not set(numbers) <= set(known):
        raise SystemExit(f"Topics are numbered {known[0]} to {known[-1]}")
    voice_id, folder, rows, respelled = speaker(), course.audio_folder(), {}, fixes(topics)
    for topic in topics:
        if topic["n"] not in numbers:
            continue
        for text in course.spoken(topic):
            speech = respelled.get(text, text)
            file = name(speech, voice_id)
            source = ("ready" if seconds(folder / file) else
                      "chapter cache" if seconds(CHAPTER_CACHE / file) else "new")
            # Until a respelled clip exists, the first recording of the sentence stays in use.
            rows[text] = dict(text=text, speech=speech, file=file, original=name(text, voice_id),
                              source=source, topic=topic["n"])
    return list(rows.values())


def playable(folder, row):
    """The clip to play for a sentence: the respelled one once recorded, else the first one."""
    return next((f for f in (row["file"], row["original"]) if seconds(folder / f)), None)


def write_manifest(folder):
    """Every valid clip of every topic, so generating one topic keeps the others."""
    clips = []
    for row in plan():
        file = playable(folder, row)
        if file:
            clips.append(dict(topic=row["topic"], text=row["text"], file=file, seconds=seconds(folder / file)))
    temporary = folder / "manifest.tmp"
    temporary.write_text(json.dumps(dict(model=MODEL, voice=VOICE, locale=LOCALE, clips=clips),
                                    ensure_ascii=False, indent=1), encoding="utf-8")
    temporary.replace(folder / "manifest.json")
    return clips


def report(rows, folder):
    for number in sorted({r["topic"] for r in rows}):
        own = [r for r in rows if r["topic"] == number]
        print(f"Topic {number}: {len(own)} clips, {sum(len(r['speech']) for r in own)} characters")
    for source, label in (("ready", "already generated"), ("chapter cache", "reused from the chapter cache, free"),
                          ("new", "still to generate (paid)")):
        chosen = [r for r in rows if r["source"] == source]
        print(f"{label}: {len(chosen)} clips, {sum(len(r['speech']) for r in chosen)} characters")
        if source == "new":
            for row in chosen:
                if row["speech"] != row["text"]:
                    print("  respelled:", row["speech"])
    print("Output folder:", folder)


async def generate(rows, folder):
    import httpx

    from apps.api import main
    from apps.api.http_voice import _synthesize

    new = [r for r in rows if r["source"] == "new"]
    if sum(len(r["speech"]) for r in new) > LIMIT:
        raise SystemExit(f"More than {LIMIT} new characters. Review the script before spending.")
    for row in rows:
        if row["source"] == "chapter cache":
            shutil.copyfile(CHAPTER_CACHE / row["file"], folder / row["file"])
    if not new:
        return
    secret = main.key()
    if not secret:
        raise SystemExit("No Sarvam key found")
    voice_id = speaker()
    async with httpx.AsyncClient(timeout=60) as client:
        for count, row in enumerate(new, 1):
            output = asyncio.Queue()
            await _synthesize(client, secret, MODEL, voice_id, False, row["speech"], output, LOCALE)
            pcm = bytearray()
            while not output.empty():
                item = output.get_nowait()
                if isinstance(item, bytes):
                    pcm.extend(item)
            if len(pcm) < 4800 or len(pcm) % 2 or not any(pcm):
                raise SystemExit("The provider returned unusable audio. Stopped. Rerun to continue.")
            temporary = folder / (row["file"] + ".tmp")
            with wave.open(str(temporary), "wb") as clip:
                clip.setparams((1, 2, RATE, 0, "NONE", ""))
                clip.writeframes(pcm)
            temporary.replace(folder / row["file"])
            write_manifest(folder)
            print(f"{count}/{len(new)} {row['file']} {len(pcm) / 2 / RATE:.1f}s", flush=True)


def run(numbers, spend=False, check=False):
    folder, rows = course.audio_folder(), plan(numbers)
    report(rows, folder)
    if check:
        missing = [r for r in rows if not playable(folder, r)]
        listed = course.clips()
        unlisted = [r for r in rows if listed.get(r["text"]) != playable(folder, r)]
        if missing or unlisted:
            raise SystemExit(f"{len(missing)} clips missing, {len(unlisted)} not in the manifest")
        print(f"{len(rows)} clips verified")
        waiting = sum(r["speech"] != r["text"] and r["source"] != "ready" for r in rows)
        if waiting:
            print(f"{waiting} pronunciation fixes not recorded yet. The first recording still plays.")
        return
    if not spend:
        print("Dry run. Nothing was requested. Add --generate to create the missing clips.")
        return
    folder.mkdir(parents=True, exist_ok=True)
    lock = folder / ".generating"
    try:
        # Two runs at once would buy the same clips twice.
        os.close(os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY))
    except FileExistsError:
        raise SystemExit(f"Another run is in progress. If none is, delete {lock}") from None
    try:
        asyncio.run(generate(rows, folder))
    finally:
        lock.unlink(missing_ok=True)
        print(f"Manifest lists {len(write_manifest(folder))} clips")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--topic", type=int, action="append", help="A topic number, repeatable. Default: 1 and 2")
    action = parser.add_mutually_exclusive_group()
    action.add_argument("--generate", action="store_true", help="Make paid requests for missing clips")
    action.add_argument("--check", action="store_true", help="Verify clips offline")
    options = parser.parse_args()
    run(options.topic or list(DEFAULT), spend=options.generate, check=options.check)
