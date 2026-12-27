"""Generate a small synthetic PDF for testing extract.py. All text here is original.

    python tools/textbook/make_fixture.py OUT.pdf              two-page Motion demo
    python tools/textbook/make_fixture.py OUT.pdf --spec S.json  pages described by a test

A spec is a list of pages. Each page may have `header`, `footer`, `image`, `hidden` and `items`.
An item is [style, text] with style heading, bold, body, left, right, shaped, rotated, bullet or raised.
A raised item is "base|small raised text|rest". A bullet item copies a layout with an oversized bullet.
"""

import argparse
import json
from pathlib import Path

import pymupdf

DEMO = [
    {"footer": "41", "items": [
        ["heading", "Motion"],
        ["heading", "4.1 Watching a cyclist"],
        ["body", "Mira rides past a blue gate and keeps a steady pace along the lane. Her friend stands beside "
                 "the gate with a clock and calls out the time every five seconds."],
        ["body", "After 20 s she has covered 60 m. Each 5 s interval adds 15 m to the total distance, so her "
                 "speed over the ride is 3 m s⁻¹."],
        ["bold", "Example 4.1"],
        ["body", "A toy cart covers 12 m in 6 s at a steady pace. Find its speed."],
        ["bold", "Solution:"],
        ["body", "Speed = 12 m ÷ 6 s = 2 m s⁻¹."],
    ]},
    {"footer": "42", "items": [
        ["heading", "4.2 Waiting at the gate"],
        ["body", "A rider who stops still sees the clock advance. The total distance already covered stays the "
                 "same during the wait, so a graph of total distance against time becomes level."],
        ["heading", "Exercises"],
        ["body", "1. A walker covers 25 m and then waits for 10 s. What is the total distance after the wait?"],
        ["body", "2. Sketch total distance against time for the walker."],
    ]},
]

STYLES = {"heading": ("hebo", 16), "bold": ("hebo", 11), "body": ("helv", 11), "left": ("helv", 11),
          "right": ("helv", 11)}


def build(spec):
    doc = pymupdf.open()
    for entry in spec:
        page = doc.new_page()
        if entry.get("image"):
            pixmap = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, 60, 60), False)
            pixmap.clear_with(200)
            page.insert_image(pymupdf.Rect(60, 90, 535, 740), pixmap=pixmap)
        for y, text in ((40, entry.get("header")), (815, entry.get("footer"))):
            if text:
                _line(page, (72, y), text, "helv", 9)
        columns = {"left": 90.0, "right": 90.0}
        y = 90.0
        for style, text in entry.get("items", ()):
            if style == "shaped":  # real Devanagari shaping, which loses its Unicode mapping
                page.insert_htmlbox(pymupdf.Rect(72, y, 523, y + 120), f"<p>{text}</p>")
                y += 130
            elif style == "rotated":
                page.insert_text((300, 600), text, fontsize=20, rotate=90)
            elif style in ("bullet", "raised"):
                writer, font = pymupdf.TextWriter(page.rect), pymupdf.Font("helv")
                if style == "bullet":
                    writer.append((72, y + 16), "\u2022 ", font=font, fontsize=16)
                    writer.append((84, y + 13), text, font=font, fontsize=11)
                else:
                    base, small, rest = text.split("|")
                    end = writer.append((72, y + 11), base, font=font, fontsize=11)[1]
                    end = writer.append((end[0], y + 7), small, font=font, fontsize=6.4)[1]
                    writer.append((end[0], y + 11), rest, font=font, fontsize=11)
                writer.write_text(page)
                y += 34
            elif style in columns:
                x = 72 if style == "left" else 310
                columns[style] = _paragraph(page, x, columns[style], 210, text, *STYLES[style])
                y = max(columns.values())
            else:
                y = _paragraph(page, 72, y, 451, text, *STYLES[style], hidden=entry.get("hidden", False))
                columns = dict.fromkeys(columns, y)
    return doc


def _font(name, text):
    if any("\u0900" <= c <= "\u097f" for c in text):
        # MuPDF's own Devanagari font, placed letter by letter. It looks unjoined on the page but
        # keeps a correct Unicode map, so tests can check exact text without a system font.
        font = pymupdf.Font(script=9, language="hi", ordering=-1)
        if "Devanagari" not in font.name:
            raise SystemExit(f"This PyMuPDF build has no Devanagari font (got {font.name}).")
        return font
    return pymupdf.Font(name)


def _line(page, point, text, font, size, hidden=False):
    writer = pymupdf.TextWriter(page.rect)
    writer.append(point, text, font=_font(font, text), fontsize=size)
    writer.write_text(page, render_mode=3 if hidden else 0)


def _paragraph(page, x, y, width, text, font, size, hidden=False):
    face, line = _font(font, text), ""
    for word in [*text.split(), None]:
        candidate = f"{line} {word}".strip()
        if word is None or face.text_length(candidate, size) > width:
            _line(page, (x, y + size), line, font, size, hidden)
            y += size * 1.3
            line = word or ""
        else:
            line = candidate
    return y + size * 1.2


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("output", type=Path)
    parser.add_argument("--spec", type=Path)
    args = parser.parse_args()
    spec = json.loads(args.spec.read_text(encoding="utf-8")) if args.spec else DEMO
    # no_new_id keeps the bytes, and so every sourceId, the same on each run.
    build(spec).save(args.output, no_new_id=True)


if __name__ == "__main__":
    main()
