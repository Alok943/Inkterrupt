"""Standalone synthetic evaluation. Explicit invocation incurs API charges.
Run from the repository root with python -m tools.compare_board --run.
No web routes, learner inputs, persisted conversations or TTS requests.
"""
import argparse
import asyncio
import json
import logging
import os
from pathlib import Path
from time import perf_counter
from unittest.mock import patch

import httpx
from sarvamai import AsyncSarvamAI
from apps.api import main, playground
from apps.api.http_voice import _batches

ROOT = Path(__file__).resolve().parents[1]
GEM = "gemini-3.5-flash-lite"
SAR = "sarvam-105b-conversations"
OUT = ROOT / "docs/private/board-benchmark"
# Original, synthetic questions only. No private chapter content.
CASES = [
    ("quadratic", "en", "Plot y = x^2 - 9 from -5 to 5. Mark both zeroes and the vertex, and explain what the zeroes mean."),
    ("linear", "hi", "y = 2x - 4 का ग्राफ बनाइए। दोनों अक्षों के साथ इसके प्रतिच्छेद बिंदु दिखाइए।"),
    ("asymmetric", "hinglish", "y = x^2 - 2x - 8 ka graph banao, dono roots ko mark karo aur samjhao."),
    ("pole", "en", "Plot y = 1/x from -5 to 5. Explain why the two branches do not meet. Mark the point at x = 2."),
    ("touch", "en", "Plot y = (x - 2)^2 for x from -2 to 6. Mark the only x-axis contact. Why is it only one distinct zero?"),
    ("degree", "en", "Show the simplification of 4x^3 - 4x^3 + 7x^2 - 2, then explain its degree."),
    ("factor", "hi", "x² − 5x + 6 = 0 को गुणनखंड बनाकर हल कीजिए। बोर्ड पर हर चरण लिखिए।"),
    ("sum", "hinglish", "2x^2 - 10x + 12 mein zeroes ka sum aur product kaise nikalte hain? Dono formulas board par dikhao."),
    ("build", "en", "Build a monic quadratic polynomial with zeroes -2 and 5. Show the factors and the expansion on the board."),
    ("equation", "en", "Solve 3x + 7 = 22. Show just one change to the equation in each board step."),
    ("point", "hinglish", "Yeh minus sign kyun aaya? Sirf selected step samjhao, phir ek chhota question pucho."),
    ("switch", "hi", "अब हिंदी में समझाइए कि इस बिंदु पर y शून्य क्यों है।"),
    ("quiz", "en", "Give me a hint, please."),
    ("process", "en", "Use two successive sketches to show how sunlight helps a leaf make food. Explain the role of water."),
    ("compare", "hinglish", "Series aur parallel circuits ko ek side-by-side comparison mein dikhao. Bulb tootne par kya hota hai?"),
]


def context(case):
    if case == "point":
        return dict(kind="math", selected="x = 8 - 3", group=["x + 3 = 8", "x = 8 - 3"])
    if case == "switch":
        return dict(kind="plot", selected="Point (4, 0)", group=["y = x - 4", "Point (4, 0)"])
    if case == "quiz":
        return dict(kind="quiz", selected="Which is a zero of x² − 16?", group=["Which is a zero of x² − 16?", "2", "4", "8"])
    return None


def keys():
    config = {}
    for line in (ROOT / ".env").read_text(encoding="utf-8-sig").splitlines():
        k, _, v = line.partition("=")
        if k.strip() in ("GEMINI_API_KEY", "GEMINI_MODEL"):
            config[k.strip()] = v.strip().strip("'\"")
    if config.get("GEMINI_MODEL", GEM) != GEM:
        raise SystemExit("Unexpected model")
    g = os.getenv("GEMINI_API_KEY") or config.get("GEMINI_API_KEY")
    s = main.key()
    if not g or not s:
        raise SystemExit("Missing credential")
    return g, s


async def gemini(client, secret, messages, row):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEM}:streamGenerateContent?alt=sse"
    payload = {"systemInstruction": {"parts": [{"text": messages[0]["content"]}]},
               "contents": [{"role": "model" if m["role"] == "assistant" else "user",
                             "parts": [{"text": m["content"]}]} for m in messages[1:]],
               "generationConfig": {"maxOutputTokens": 1024}}
    async with client.stream("POST", url, headers={"x-goog-api-key": secret}, json=payload) as r:
        if r.status_code != 200:
            row["http"] = r.status_code
            try:
                e = json.loads(await r.aread())["error"]
                row["status"] = e.get("status")
                row["reason"] = [d.get("reason") for d in e.get("details", []) if d.get("reason")]
                for label in ("quota", "not found", "not available", "unsupported", "permission", "billing", "leaked", "invalid", "expired", "location"):
                    if label in e.get("message","").lower():
                        row["category"] = label
                        break
            except (ValueError, KeyError):
                pass
            r.raise_for_status()
        async for line in r.aiter_lines():
            if not line.startswith("data:") or line[5:].strip() == "[DONE]":
                continue
            data = json.loads(line[5:])
            usage = data.get("usageMetadata", {})
            if usage:
                row["tokens"] = [usage.get(k,0) for k in ("promptTokenCount","candidatesTokenCount","thoughtsTokenCount")]
            for candidate in data.get("candidates", []):
                for part in candidate.get("content", {}).get("parts", []):
                    if not part.get("thought") and part.get("text"):
                        yield part["text"]


async def trial(model, case, gc, sc, secret):
    name, language, question = case
    row = dict(case=name, model=model, lang=language, board=[], speech=[], raw="")
    original = main.tutor_tokens
    start = perf_counter()

    def stamp(key):
        row.setdefault(key, round((perf_counter()-start)*1000))

    async def stream(client, messages):
        source = gemini(gc,secret,messages,row) if model == GEM else original(sc,messages)
        stamp("request")
        try:
            async for text in source:
                if text.strip():
                    stamp("token")
                row["raw"] += text
                yield text
        finally:
            await source.aclose()

    async def fake_tts(phrases, deliver, mark, *args, **kwargs):
        async for sentence, cues in _batches(phrases):
            stamp("phrase")
            for cue in cues:
                stamp("board_ms")
                row["board"].append(playground.ground_sketch(cue, sentence))
            row["speech"].append(sentence)

    async def send(kind, value):
        if kind == "playground.cue":
            stamp("board_ms")
            row["board"].append(value)
        if kind == "text":
            row["speech"].append(value)

    ctx = context(name)
    past = []
    if name in ("switch","point"):
        past = [dict(role="user", content="Show the first step."),
                dict(role="assistant",content="Start with "+ctx["group"][0]+".")]
    try:
        with patch.object(main, "tutor_tokens", stream), patch.object(main, "stream_reply", fake_tts):
            async with asyncio.timeout(60):
                await main.answer(sc,question,send,step=None,any_topic=True,level="10",
                                  language=language,playground_focus=json.dumps(ctx,ensure_ascii=False) if ctx else "",
                                  interrupted=past,secret="unused")
        stamp("finish")
        if not row["speech"]:
            row["error"]="empty"
    except Exception as e:
        while isinstance(e,BaseExceptionGroup):
            e=e.exceptions[0]
        row["error"]=type(e).__name__
        if getattr(e,"status_code",None):
            row["http"]=e.status_code
    return row


async def run():
    logging.disable(logging.CRITICAL)
    g,s=keys()
    os.environ.update(INKTERRUPT_HTTP_TTS_MODEL="bulbul:v4-pro",INKTERRUPT_PRIMARY=SAR,INKTERRUPT_GLM_BACKUP="off")
    os.environ.pop("INKTERRUPT_EXPRESSIVE_MODEL",None)
    sc=AsyncSarvamAI(api_subscription_key=s)
    OUT.mkdir(exist_ok=True,parents=True)
    dest=OUT/"runs.jsonl"
    done=set()
    if dest.exists():
        for line in dest.read_text(encoding="utf8").splitlines():
            r=json.loads(line)
            if not r.get("error"):
                done.add((r["case"],r["model"]))
    async with httpx.AsyncClient(timeout=50) as gc:
        for i,case in enumerate(CASES):
            for model in ((GEM,SAR) if i%2==0 else (SAR,GEM)):
                if (case[0],model) in done:
                    continue
                row=await trial(model,case,gc,sc,g)
                print({k:v for k,v in row.items() if k not in ("raw","speech","board","tokens")},flush=True)
                with dest.open("a",encoding="utf8") as f:
                    f.write(json.dumps(row,ensure_ascii=False)+"\n")
                if row.get("error") and (i==0 or row.get("http") in [400,401,403,404,429]):
                    return


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--run",required=True,action="store_true")
    parser.parse_args()
    asyncio.run(run())
