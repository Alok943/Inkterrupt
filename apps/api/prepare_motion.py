"""Run python -m apps.api.prepare_motion before the web build."""
import os
import wave
from pathlib import Path
from time import perf_counter

import httpx

from .main import VOICES, key

CLIPS = {
    "ride": "<happy>चलो, इस साइकिल के साथ एक graph बनाते हैं।</happy> नीचे घड़ी देखो। जैसे जैसे साइकिल आगे जा रही है, graph पर बिंदु ऊपर जा रहा है।",
    "predict": "बीस सेकंड में साठ मीटर। अब लाल बत्ती पर साइकिल बीस सेकंड रुकेगी। तुम्हें क्या लगता है, line ऊपर जाएगी, नीचे आएगी, या उसी ऊँचाई पर रहेगी?",
    "test": "अब अपनी चुनी हुई line से मिलाकर देखो। घड़ी चल रही है। पहिए रुके हैं। हर पल distance की reading क्या है?",
    "challenge": "साठ मीटर ही रहे। इसलिए line horizontal है और speed शून्य। अब दूसरी साइकिल की reading दस सेकंड में नब्बे से एक सौ बीस मीटर हुई। उसकी average speed क्या थी?",
    "correct": "<happy>बिल्कुल, तीन मीटर प्रति सेकंड!</happy> तुमने दस सेकंड में तय किए गए तीस मीटर गिने।",
    "zero": "पहली साइकिल रुकी थी। दूसरी ने दस सेकंड में तीस मीटर तय किए। तीस को दस से बाँटो, यानी तीन मीटर प्रति सेकंड।",
    "total": "एक सौ बीस अंतिम reading है। शुरुआत के नब्बे घटाओ तो तीस मीटर मिले। दस सेकंड में तीस मीटर, यानी तीन मीटर प्रति सेकंड।",
}


def prepare(clips, folder):
    model = os.environ["INKTERRUPT_NARRATION_MODEL"]
    token = key()
    if not token:
        raise RuntimeError("Missing Sarvam credentials")
    out = Path(__file__).resolve().parents[1] / "web/public/narration" / folder
    out.mkdir(parents=True, exist_ok=True)
    with httpx.Client(timeout=90, headers={"api-subscription-key": token}) as client:
        for name, text in clips.items():
            start = perf_counter()
            response = client.post("https://api.sarvam.ai/text-to-speech/stream", json={
                "model": model, "text": text, "language_code": "hi-IN", "speaker": VOICES["mohit"],
                "speech_sample_rate": 24000, "output_audio_codec": "linear16",
            })
            response.raise_for_status()
            pcm = response.content
            if "audio/pcm" not in response.headers.get("content-type", "") or not pcm or len(pcm) % 2:
                raise ValueError(f"Unexpected PCM for {name}")
            if response.headers.get("x-tts-warnings"):
                print(name, response.headers["x-tts-warnings"])
            with wave.open(str(out / f"{name}.wav"), "wb") as wav:
                wav.setparams((1, 2, 24000, 0, "NONE", ""))
                wav.writeframes(pcm)
            print(name, round(len(pcm)/48000, 2), "s audio generated in", round(perf_counter()-start, 2), "s")


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--draw", action="store_true", help="Prepare drawing feedback only")
    if parser.parse_args().draw:
        from .draw_clips import CLIPS as drawing
        prepare(drawing, "draw")
    else:
        prepare(CLIPS, "motion")
