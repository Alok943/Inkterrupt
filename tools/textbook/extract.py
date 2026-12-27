"""Extract one permitted, text-based textbook chapter PDF into traceable JSONL.

Offline. Reads one PDF and writes one output folder, both outside Git. See README.md.
Only `read_pdf` needs PyMuPDF; everything else is standard library.
"""

import argparse
import hashlib
import json
import re
import statistics
import sys
import unicodedata
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path

FIELDS = ("sourceId", "title", "edition", "level", "subject", "chapter", "section", "pdfPage",
          "printedPage", "language", "kind", "text", "synthetic")
MIN_WORDS, MAX_WORDS = 200, 300
MARGIN = 0.09  # share of page height treated as header or footer
DIMENSIONS = (384, 768)
FLOAT32_BYTES = 4

NUMBER = r"(?:[0-9]{1,4}|[०-९]{1,4}|[ivxlc]{1,7})"
SEPARATOR = r"\s*(?::|[.\-–—](?=\s|$)|$)"
COUNT = r"(?:\s*\d+(?:\.\d+)*)?"
CUES = (
    ("solution", re.compile(
        rf"(?:Solutions?|SOLUTIONS?|Answers?|ANSWERS?|Ans|हल|उत्तर){COUNT}{SEPARATOR}"
        r"|(?:Answers|ANSWERS|Solutions|SOLUTIONS) (?:to|TO) .{1,60}$|उत्तरमाला\s*$|(?i:Answer Key)$")),
    ("example", re.compile(
        r"(?:(?:Worked|Solved|WORKED|SOLVED)\s+)?(?:Example|EXAMPLE|उदाहरण)"
        rf"(?:\s+\d+(?:\.\d+)*(?=\W|$)|{SEPARATOR})")),
    ("exercise", re.compile(
        rf"(?:Exercises?|EXERCISES?|Questions?|QUESTIONS?|Problems?|PROBLEMS?|अभ्यास|प्रश्नावली|प्रश्न)"
        rf"{COUNT}{SEPARATOR}|Revise, Reflect, Refine$"
        r"|Activity \d+(?:\.\d+)*\s*:|Pause and Ponder$|Think It Over$")),
)
BOX = re.compile(r"Activity|Pause and|Think It")  # question boxes inside a section, not sections
ANSWER_KEY = re.compile(r"Answer Key$", re.I)
SUMMARY = re.compile(r"(?:What (?:you|we) have learnt|Summary|आपने क्या सीखा|सारांश)", re.I)
QUESTION = re.compile(r"\(?(?:Q\.?\s*)?[\da-zA-Z०-९]{1,3}[.)]|.*\?")
SYMBOL_FONT = re.compile(r"wingdings|webdings|dingbats", re.I)
# Ticks and crosses carry meaning in tables. Every other drawing from a symbol font is a bullet.
MARKS = {"wingdings2": {"P": "✓", "O": "✗"}, "wingdings": {"\u00fc": "✓", "\u00fb": "✗"}}
INLINE_SOLUTION = re.compile(r"(?<=\s)(?:Solution|Answer|Ans\.?|हल|उत्तर)\s*:(?=\s|$)")
SENTENCE_END = re.compile(r"(?<=[.?!।])\s+")
SUPERSCRIPTS = str.maketrans("0123456789+-−–=()n", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁻⁻⁼⁽⁾ⁿ")
DEVANAGARI = re.compile(r"[\u0900-\u097f]")
LATIN = re.compile(r"[A-Za-z]")
# A dependent vowel sign or virama cannot start a word. Latin Extended or IPA letters beside
# Devanagari are what a shaped font without a usable Unicode map produces.
BROKEN_HINDI = re.compile(r"^[\u093a-\u094f\u0962\u0963]|[\u0180-\u02af]")


class ExtractError(Exception):
    """A problem the person running the tool can fix."""


@dataclass
class Line:
    text: str
    size: float = 11.0
    bold: bool = False
    x0: float = 72.0
    y0: float = 100.0
    x1: float = 500.0
    y1: float = 112.0
    number: int = 0  # reading order on the page, used by review files
    start: str | None = None  # a reviewer says a new passage of this kind starts here
    kind: str = ""  # what happened to the line, shown in review files
    section: str | None = None
    plain: bool = False  # a joined formula is never a heading or label, whatever its font size
    table: bool = False  # the text is a whole table, kept as its own paragraph
    title: bool = False  # a reviewer says this line is a heading
    placed: bool = False


@dataclass
class Page:
    number: int
    blocks: list = field(default_factory=list)  # each block is a list of Line
    raw: str = ""
    label: str | None = None
    width: float = 595.0
    height: float = 842.0
    images: int = 0
    image_share: float = 0.0
    has_marks: bool = False  # anything drawn at all
    invisible_share: float = 0.0
    rotated: int = 0
    superscripts: int = 0
    error: str | None = None
    # Filled in by analysis.
    status: str = "ok"
    printed: str | None = None
    flags: list = field(default_factory=list)
    ordered: list | None = None
    lines: list = field(default_factory=list)
    asides: list = field(default_factory=list)

    def flag(self, name):
        if name not in self.flags:
            self.flags.append(name)


def clean(text):
    """Collapse layout whitespace. All other characters stay exactly as extracted."""
    text = "".join(c for c in text if c.isspace() or unicodedata.category(c) != "Cc")
    text = re.sub(r"\s+", " ", text.replace("\u00ad", "")).strip()
    return re.sub(r"(?<=[⁺⁻]) (?=[⁰¹²³⁴-⁹])", "", text)  # "s⁻ ¹" is one raised number


# --- PDF reading -----------------------------------------------------------------------------

def read_pdf(data, wanted=None):
    try:
        import pymupdf
    except ImportError as error:
        raise ExtractError("PyMuPDF is not available in this Python. See tools/textbook/README.md.") from error
    pymupdf.TOOLS.mupdf_display_errors(False)
    pymupdf.TOOLS.mupdf_display_warnings(False)
    try:
        doc = pymupdf.open(stream=data, filetype="pdf")
    except Exception as error:
        raise ExtractError(f"The source could not be opened as a PDF: {error}") from error
    with doc:
        if doc.needs_pass:
            raise ExtractError("The PDF is password protected.")
        total = doc.page_count
        first, last = wanted or (1, total)
        if not 1 <= first <= last <= total:
            raise ExtractError(f"--pages must fall within 1-{total}.")
        labelled = bool(doc.get_page_labels())
        pages = []
        for number in range(first, last + 1):
            try:
                pages.append(_read_page(pymupdf, doc[number - 1], number, labelled))
            except Exception as error:  # one damaged page must not hide the others
                pages.append(Page(number, error=f"{type(error).__name__}: {error}"))
        return total, pages


def symbol_text(text, font):
    marks = MARKS.get(re.sub(r"[^a-z0-9]|regular", "", font.lower()), {})
    plain = "".join(chr(ord(c) - 0xF000) if 0xF000 <= ord(c) <= 0xF0FF else c for c in text)
    if plain.strip() and all(c in marks or c.isspace() for c in plain):
        return "".join(marks.get(c, c) for c in plain)
    return re.sub(r"\S+", "•", text)


def _read_page(pymupdf, source, number, labelled):
    # PyMuPDF's default flags replace a glyph that has no Unicode value with an unrelated character.
    # These flags leave a visible U+FFFD instead, in the page text and in the passages.
    flags = pymupdf.TEXT_PRESERVE_WHITESPACE | pymupdf.TEXT_MEDIABOX_CLIP
    raw = source.get_text("text", flags=flags | pymupdf.TEXT_PRESERVE_LIGATURES)
    page = Page(number, raw=raw, width=source.rect.width, height=source.rect.height)
    page.label = (source.get_label() or None) if labelled else None
    area = abs(source.rect) or 1
    infos = source.get_image_info()
    page.images = len(infos)
    page.image_share = max((abs(pymupdf.Rect(i["bbox"]) & source.rect) / area for i in infos), default=0.0)
    page.has_marks = bool(source.get_bboxlog())
    counts = Counter()
    for span in source.get_texttrace():
        counts[span["type"] == 3] += len(span["chars"])
    page.invisible_share = counts[True] / (sum(counts.values()) or 1)
    # Without PRESERVE_LIGATURES a drawn "fi" ligature becomes the letters f and i.
    for block in source.get_text("dict", flags=flags)["blocks"]:
        lines = []
        for line in block.get("lines", ()):
            parts, weights = [], Counter()
            words = [s for s in line["spans"] if s["text"].strip() and not SYMBOL_FONT.search(s["font"])]
            largest = max((s["size"] for s in words), default=0)
            for span in line["spans"]:
                text = span["text"]
                if SYMBOL_FONT.search(span["font"]):
                    # Letters in a symbol font are drawings. A bullet can be stored as "y".
                    parts.append(symbol_text(text, span["font"]))
                    continue
                if "rupee" in span["font"].lower():
                    text = text.replace("`", "₹")
                # The flag alone is unreliable. Text beside a large bullet is marked as raised too.
                small = span["size"] < largest * 0.8
                if small and span["flags"] & pymupdf.TEXT_FONT_SUPERSCRIPT and text.strip():
                    raised = text.translate(SUPERSCRIPTS) if re.fullmatch(r"[\d+\-−–=()\s]+|\s*n\s*", text) else text
                    page.superscripts += raised != text
                    text = raised
                else:
                    bold = bool(span["flags"] & pymupdf.TEXT_FONT_BOLD) or "bold" in span["font"].lower()
                    weights[round(span["size"], 1), bold] += len(text.strip())
                parts.append(text)
            text = clean("".join(parts))
            if not text:
                continue
            if abs(line["dir"][1]) > 0.02 or line["dir"][0] < 0:
                page.rotated += 1  # watermarks and axis titles; kept in the page text file
                continue
            size, bold = weights.most_common(1)[0][0] if weights else (0.0, False)
            lines.append(Line(text, size, bold, *line["bbox"]))
        if lines:
            page.blocks.append(lines)
    return page


# --- Headers, footers and printed page numbers -------------------------------------------------

def _in_margin(page, line):
    middle = (line.y0 + line.y1) / 2
    return middle < page.height * MARGIN or middle > page.height * (1 - MARGIN)


def _running_key(text):
    return clean(re.sub(r"[0-9०-९|•·–—-]+", " ", text)).casefold()


def strip_furniture(pages, names):
    """Read printed page numbers from headers and footers, then drop those lines from the body.

    A number counts when it stands alone. Beside a running title it counts only if another page
    shows matching numbering, because "Unit 2" also looks like a title with a number. PDF page
    positions are never used to supply a missing number, only to reject an inconsistent one.
    """
    largest = body_size(pages) * 1.3  # a bigger numeral is a chapter number
    # A running title repeats at the same height. A cross-reference such as "Chapter 9" does not.
    seen = Counter()
    for page in pages:
        seen.update({(_running_key(l.text), round(l.y0 / 8)) for b in page.blocks for l in b if _in_margin(page, l)})
    running = {key for (key, _), count in seen.items() if key and count > 1}
    fixed = {place for place, count in seen.items() if place[0] and count > 1}
    titles = {_running_key(name) for name in names}
    running |= titles
    numbers = []
    candidates = {}
    for page in pages:
        alone, beside, blocks = set(), set(), []
        for block in page.blocks:
            kept = []
            for line in block:
                if not _in_margin(page, line):
                    kept.append(line)
                    continue
                bare = line.text.strip(" |•·–—-")
                number = re.fullmatch(rf"(?:Page |पृष्ठ )?({NUMBER})", bare)
                edge = re.fullmatch(rf"({NUMBER})\W*\s\W*(.+)|(.+?)\W*\s\W*({NUMBER})", bare)
                if number and line.size <= largest:
                    alone.add(number[1])
                    numbers.append((page, line, number[1]))
                    kept.append(line)  # removed below only if it is this page's number
                elif edge and _running_key(edge[2] or edge[3]) in running:
                    beside.add(edge[1] or edge[4])
                elif _running_key(line.text) not in titles and (
                        _running_key(line.text), round(line.y0 / 8)) not in fixed and not line.text.startswith("Reprint 20"):
                    kept.append(line)
            if kept:
                blocks.append(kept)
        page.blocks = blocks
        candidates[page.number] = alone, beside
    offsets = Counter(int(value) - number for number, (alone, beside) in candidates.items()
                      for value in alone | beside if value.isdecimal())
    usual, votes = offsets.most_common(1)[0] if offsets else (0, 0)
    for page in pages:
        alone, beside = candidates[page.number]
        expected = str(page.number + usual)
        if votes >= 3 and expected in alone and len(alone) > 1:
            alone = {expected}  # the other numbers are part of a formula or table near the edge
        found = alone | {v for v in beside if v.isdecimal() and offsets[int(v) - page.number] > 1}
        if len(found) == 1:
            page.printed = found.pop()
        elif found:
            page.flag("conflicting_printed_page_numbers")
    conflicting = [p for p in pages if "conflicting_printed_page_numbers" in p.flags]
    printed = {p.number: p.printed for p in pages}
    _reject_inconsistent(pages)
    removed = {id(line) for page, line, value in numbers if value == printed[page.number]
               and (page.printed or votes < 3) or page in conflicting}
    for page in pages:
        page.blocks = [kept for block in page.blocks if (kept := [l for l in block if id(l) not in removed])]
    for page in pages:
        if page.printed is None:
            page.flag("printed_page_unknown")
        elif page.label and page.label != page.printed:
            page.flag("pdf_page_label_differs")


def _reject_inconsistent(pages):
    repeated = Counter(p.printed for p in pages if p.printed)
    offsets = Counter(int(p.printed) - p.number for p in pages if p.printed and p.printed.isdecimal())
    usual, votes = offsets.most_common(1)[0] if offsets else (0, 0)
    for page in pages:
        if page.printed is None:
            continue
        stray = votes >= 3 and page.printed.isdecimal() and int(page.printed) - page.number != usual
        if repeated[page.printed] > 1 or stray:
            page.printed = None
            page.flag("inconsistent_printed_page_number")


# --- Page checks -------------------------------------------------------------------------------

def check_page(page, language):
    """Set the status. Anything but `ok` yields no passages."""
    text = " ".join(line.text for block in page.blocks for line in block)
    words = text.split()
    if page.error:
        page.status = "unreadable"
        page.flag("page_read_error")
    elif len(words) < 5 and (page.images or (not page.raw.strip() and page.has_marks)):
        page.status = "image_only"
    elif not words:
        page.status = "blank"
    elif page.invisible_share > 0.5:
        page.status = "unreadable"
        page.flag("hidden_text_layer_probably_ocr")
    else:
        _check_characters(page, text, words, language)
    if page.status == "ok" and page.image_share >= 0.5:
        page.flag("large_image_may_contain_text")
    if page.rotated:
        page.flag("rotated_text_excluded")
    if has_stacked_formula(page):
        page.flag("possible_stacked_formula")


def has_stacked_formula(page):
    """A line partly level with an equation is probably a fraction part, whose layout text loses."""
    lines = [line for block in page.blocks for line in block]
    for equation in (line for line in lines if "=" in line.text):
        for other in lines:
            shared = min(equation.y1, other.y1) - max(equation.y0, other.y0)
            height = min(equation.y1 - equation.y0, other.y1 - other.y0) or 1
            if other is not equation and 0.25 < shared / height < 0.75:
                return True
    return False


def _check_characters(page, text, words, language):
    bad = sum(c == "\ufffd" or "\ue000" <= c <= "\uf8ff" or (ord(c) < 32) for c in text)
    if bad:
        page.flag("unmapped_characters")
        if bad / len(text) > 0.02:
            page.status = "unreadable"
    hindi, latin = len(DEVANAGARI.findall(text)), len(LATIN.findall(text))
    share = hindi / ((hindi + latin) or 1)
    if (language == "hi" and share < 0.4) or (language == "en" and share > 0.5):
        page.status = "unreadable"
        page.flag("script_does_not_match_language")
    hindi_words = sum(bool(DEVANAGARI.search(word)) for word in words)
    broken = sum(bool(BROKEN_HINDI.search(word)) for word in words) if hindi_words else 0
    if broken:
        page.flag("damaged_devanagari")
        if broken / hindi_words > 0.02:
            page.status = "unreadable"


def order_blocks(page):
    """Reading order: top to bottom, with side-by-side columns read left then right."""
    def box(block):
        return min(l.x0 for l in block), min(l.y0 for l in block), max(l.x1 for l in block), max(l.y1 for l in block)

    middle = page.width / 2
    ordered, left, right = [], [], []

    def flush():
        if left and right and box(left[0])[1] < box(right[-1])[3] and box(right[0])[1] < box(left[-1])[3]:
            page.flag("column_order_inferred")
            ordered.extend(left + right)
        else:
            ordered.extend(sorted(left + right, key=lambda b: box(b)[1]))
        left.clear()
        right.clear()

    def separate(block):
        """The PDF reader can put level lines from two columns into one block."""
        first = [l for l in block if l.x1 <= middle + 5]
        second = [l for l in block if l.x0 >= middle - 5 and l.x1 > middle + 5]
        level = any(a.y0 < b.y1 and b.y0 < a.y1 for a in first for b in second)
        return [first, second] if level and len(first) + len(second) == len(block) else [block]

    blocks = [part for block in page.blocks for part in separate(block)]
    for block in sorted(blocks, key=lambda b: (box(b)[1], box(b)[0])):
        x0, _, x1, _ = box(block)
        if x0 >= middle - 5:
            right.append(block)
        elif x1 <= middle + 5:
            left.append(block)
        else:
            flush()
            ordered.append(block)
    flush()
    return ordered


# --- Review: a person or agent marks numbered lines; it cannot add wording ----------------------

# Printed symbols that some PDFs store as a blank. Adding one is logged for a person to check.
ADDABLE = set("+-=×÷±π→←↔⇒Δθ°<>≤≥≈√∞")
KINDS = ("explanation", "example", "exercise", "solution")
DECISIONS = ("approved", "needs_visual", "blank", "blocked")


def number_lines(page):
    page.ordered = order_blocks(page)
    page.lines = [line for block in page.ordered for line in block]
    for number, line in enumerate(page.lines, 1):
        line.number = number


def symbols(text):
    """Letters, digits and signs whose loss or invention would change a formula."""
    text = re.sub("[−–—‒]", "-", unicodedata.normalize("NFKC", text))
    return Counter(c for c in text if c.isalnum() or c in "+-=")


def line_numbers(value):
    if not isinstance(value, str) or not re.fullmatch(r"\d+(?:-\d+)?(?:,\d+(?:-\d+)?)*", value):
        raise ExtractError(f'Review lines must look like "4" or "4-9,12", not {value!r}.')
    numbers = []
    for part in value.split(","):
        first, _, last = part.partition("-")
        numbers += range(int(first), int(last or first) + 1)
    return numbers


def table_rows(value):
    """Rows such as "16,17,27-31" list one line per cell; "16+17" joins two lines in one cell.
    Nothing between two commas is a blank cell."""
    if not isinstance(value, list) or len(value) < 2:
        raise ExtractError("A table needs a list of at least two rows.")
    rows = []
    for row in value:
        cells = []
        for part in str(row).split(","):
            if not part:
                cells.append([])
            elif "+" in part:
                cells.append([line_numbers(n)[0] for n in part.split("+")])
            else:
                cells += [[n] for n in line_numbers(part)]
        rows.append(cells)
    return rows


def load_review(path, digest):
    try:
        review = json.loads(path.read_text(encoding="utf-8"))
        if review["sha256"] != digest:
            raise ExtractError("The review file belongs to a different PDF.")
        if not all(isinstance(e, dict) for e in review["edits"]) or not all(type(n) is int for n in review["reviewedPages"]):
            raise TypeError
    except (ValueError, KeyError, TypeError) as error:
        raise ExtractError(f"The review file is not valid: {error or type(error).__name__}") from error
    return review


def apply_review(pages, review):
    """Apply the edits and return a summary for the report. Any doubtful edit stops the run."""
    known = {page.number: page for page in pages if page.ordered is not None}
    unknown = set(review["reviewedPages"]) - {page.number for page in pages}
    if unknown:
        raise ExtractError(f"reviewedPages lists pages that were not read: {sorted(unknown)}.")
    removed, used, dropped, formulas, added = set(), set(), [], [], []
    # Formula and symbol edits come first, so a table or side note can hold a repaired line.
    for edit in sorted(review["edits"], key=lambda e: e.get("action") not in ("formula", "symbol")):
        page, action = known.get(edit.get("pdfPage")), edit.get("action")
        where = f"Review edit {json.dumps(edit, ensure_ascii=False)}"
        if page is None:
            raise ExtractError(f"{where}: no readable page with that number.")
        rows = table_rows(edit.get("rows")) if action == "table" else []
        numbers = [n for row in rows for cell in row for n in cell] or line_numbers(edit.get("lines"))
        if max(numbers) > len(page.lines) or min(numbers) < 1:
            raise ExtractError(f"{where}: the page has lines 1-{len(page.lines)}.")
        lines = [page.lines[number - 1] for number in numbers]
        if action == "start":
            if len(lines) != 1 or edit.get("kind") not in KINDS:
                raise ExtractError(f"{where}: start needs one line and a valid kind.")
            lines[0].start = edit["kind"]
            continue
        if action == "heading":
            for line in lines:
                line.title = True
            continue
        if action not in ("drop", "aside", "formula", "symbol", "table"):
            raise ExtractError(f"{where}: unknown action.")
        fixed = [n for n in numbers if page.lines[n - 1].kind in ("formula", "symbol")
                 and id(page.lines[n - 1]) not in removed and action in ("aside", "table")]
        if len(set(numbers)) != len(numbers) or any((page.number, n) in used for n in numbers if n not in fixed):
            raise ExtractError(f"{where}: a line is used twice.")
        used.update((page.number, n) for n in numbers)
        source = " ".join(line.text for line in lines)
        if action == "formula":
            text = edit.get("text")
            if not isinstance(text, str) or symbols(text) != symbols(source):
                raise ExtractError(f"{where}: text must reuse exactly the letters, digits and + - = signs of {source!r}.")
            new = {c for c in unicodedata.normalize("NFKC", text) if not c.isspace() and not c.isalnum()}
            new -= set(unicodedata.normalize("NFKC", source)) | set("÷/()[]{}+-=−–—‒")
            if new - ADDABLE:
                raise ExtractError(f"{where}: these signs are not in the lines: {' '.join(sorted(new - ADDABLE))}")
            lines[0].text, lines[0].kind, lines[0].plain = clean(text), "formula", True
            if new:
                added.append({"pdfPage": page.number, "from": source, "to": lines[0].text})
            formulas.append({"pdfPage": page.number, "from": source, "to": lines[0].text})
            lines = lines[1:]
        elif action == "symbol":
            text = edit.get("text")
            before, after = (re.sub(r"\s", "", re.sub("[−–]", "-", t)) for t in (source, str(text)))
            extra, rest = Counter(after) - Counter(before), iter(after)
            in_order = all(character in rest for character in before)  # 12 R may become 12πR, never 21πR
            if len(lines) != 1 or not in_order or not extra or set(extra) - ADDABLE:
                raise ExtractError(f"{where}: text must be the line, in the same order, plus only these symbols: "
                                   f"{''.join(sorted(ADDABLE))}")
            lines[0].text, lines[0].kind = clean(text), "symbol"
            added.append({"pdfPage": page.number, "from": source, "to": lines[0].text})
            continue
        elif action == "table":
            text = "\n".join(" | ".join(" ".join(page.lines[n - 1].text for n in cell) for cell in row) for row in rows)
            if "kind" in edit:  # like an aside, for a table that interrupts a paragraph
                if edit["kind"] not in KINDS:
                    raise ExtractError(f"{where}: table has an unknown kind.")
                page.asides.append((min(numbers), [text], edit["kind"]))
                for line in lines:
                    line.kind = action
                    removed.add(id(line))
                continue
            # The table stands where its first line stood on the page.
            first = min(lines, key=lambda line: line.number)
            first.text, first.kind, first.plain, first.table = text, "table", True, True
            lines = [line for line in lines if line is not first]
        elif action == "aside":
            if edit.get("kind", "explanation") not in KINDS:
                raise ExtractError(f"{where}: aside has an unknown kind.")
            page.asides.append((min(numbers), [line.text for line in lines], edit.get("kind", "explanation")))
        else:
            dropped.append({"pdfPage": page.number, "text": source})
        for line in lines:
            line.kind = action
            removed.add(id(line))
    for page in known.values():
        if any((line.start or line.title) and id(line) in removed for line in page.lines):
            raise ExtractError(f"Page {page.number}: a start or heading edit points to a removed line.")
        page.ordered = [kept for block in page.ordered if (kept := [l for l in block if id(l) not in removed])]
    return {"reviewedPages": sorted(set(review["reviewedPages"])), "edits": len(review["edits"]),
            "droppedWords": sum(len(d["text"].split()) for d in dropped), "dropped": dropped, "formulas": formulas,
            "symbolsAddedCheckByHand": added}


def write_review_files(data, pages, folder):
    import pymupdf
    folder.mkdir(exist_ok=True)
    with pymupdf.open(stream=data, filetype="pdf") as doc:
        for page in pages:
            listing = "".join(f"{l.number:03d} {l.kind or '-':11} | {l.text.replace(chr(10), ' // ')}\n" for l in page.lines)
            (folder / f"page-{page.number:04d}.txt").write_bytes(listing.encode("utf-8", "backslashreplace"))
            source = doc[page.number - 1]
            source.get_pixmap(dpi=120).save(folder / f"page-{page.number:04d}-plain.png")
            for line in page.lines:
                source.insert_text((max(line.x0 - 11, 1), line.y1 - 3), str(line.number), fontsize=6.5, color=(1, 0, 0))
            source.get_pixmap(dpi=120).save(folder / f"page-{page.number:04d}.png")


# --- Sections, kinds and passages --------------------------------------------------------------

def body_size(pages):
    sizes = Counter()
    for page in pages:
        for block in page.blocks:
            for line in block:
                sizes[line.size] += len(line.text)
    return sizes.most_common(1)[0][0] if sizes else 0.0


def is_heading(line, body, language=None):
    if SUMMARY.fullmatch(line.text):
        return True
    if language == "en" and not LATIN.search(line.text):
        return False  # for example a Hindi road sign inside a picture
    if len(re.findall(r"[^\W\d_]", line.text)) < 3 or len(line.text.split()) > 15 or line.text.endswith((".", "।")):
        return False
    return line.size >= body * 1.15 or (line.bold and bool(re.match(r"[\d०-९]+(?:\.[\d०-९]+)+\s", line.text)))


def find_cue(line, first):
    for kind, pattern in CUES:
        match = pattern.match(line.text)
        # A wrapped paragraph can end with a line that is only "Answer". Without punctuation the
        # word must start a block or be bold to count.
        if match and (first or line.bold or match[0] != line.text or line.text.endswith(":")):
            return kind
    return None


def join_lines(lines, vocabulary):
    text = ""
    for line in lines:
        if text.endswith("-") and line[:1].islower():
            head, tail = text.split()[-1][:-1], re.match(r"\w*", line)[0]
            # Remove a line-end hyphen only when the joined word is used elsewhere in the chapter.
            text = (text[:-1] if (head + tail).casefold() in vocabulary else text) + line
        else:
            text = f"{text} {line}" if text else line
    return text


class Segmenter:
    """Carries section and kind across pages and yields (unit, section, kind, paragraph)."""

    def __init__(self, body, chapter_names, vocabulary, language=None):
        self.body, self.vocabulary, self.language = body, vocabulary, language
        self.names = {_running_key(name) for name in chapter_names}
        self.section, self.kind, self.unit, self.paragraphs = None, "explanation", 0, 0
        self.answer_key = False

    def gap(self):
        """An unread page may have changed the section. Stay inside a solution so none leaks."""
        self.section = None
        self.unit += 1
        if self.kind != "solution":
            self.kind = "explanation"

    def is_title(self, text):
        """A chapter title can be split over several large lines."""
        key = _running_key(text)
        return any(f" {key} " in f" {name} " for name in self.names)

    def start(self, kind):
        self.kind, self.paragraphs = kind, 0
        self.unit += 1

    def page(self, page):
        out = []
        carried, opening = self.kind == "solution", self.section
        heading, label = None, None
        for block in order_blocks(page) if page.ordered is None else page.ordered:
            pending = []

            def flush():
                if pending:
                    text = join_lines(pending, self.vocabulary)
                    out.append((self.unit, self.section, self.kind, text))
                    label_only = any(pattern.fullmatch(text) for _, pattern in CUES)
                    self.paragraphs += not label_only
                    if carried:
                        page.flag("solution_continues_from_earlier_page")
                    if self.paragraphs > 1 and self.kind in ("solution", "example"):
                        page.flag(f"{self.kind}_extent_inferred")
                    if self.kind == "exercise" and not label_only and not QUESTION.match(text):
                        page.flag("exercise_extent_inferred")
                    pending.clear()

            for index, line in enumerate(block):
                cue, title = find_cue(line, index == 0), is_heading(line, self.body, self.language)
                close = heading and 0 <= line.y0 - heading.y0 < heading.size * 2 and heading.size == line.size
                if line.start:
                    cue, title = line.start, False
                elif line.plain:
                    cue, title = None, False
                elif line.title:
                    cue, title = None, True
                elif close and not cue and line.bold and heading.bold and len(line.text.split()) <= 8:
                    title = True  # the end of a heading that runs over two lines
                if ANSWER_KEY.match(line.text) and title:
                    self.answer_key = True
                elif self.answer_key and not line.start:
                    # Labels in an answer key name the questions. The text stays an answer.
                    if cue or title:
                        self.section = f"Answer Key, {line.text}" if title and not cue else self.section
                    cue, title = None, False
                if line.start and label and line.start == self.kind and line.number == label.number + 1:
                    cue = None  # the label just above has already started this passage
                label = line if cue and not line.start else None
                if cue or title:
                    flush()
                    carried = False
                if cue:
                    if title and not BOX.match(line.text):
                        self.section = line.text
                    self.start(cue)
                elif title:
                    if close and not re.match(r"[\d०-९]+\.", line.text):
                        self.section = f"{self.section} {line.text}" if self.section else None
                    else:
                        self.start("explanation")
                        name = re.sub(r"^(?:chapter|अध्याय)\b\s*[\d०-९]*\W*", "", line.text, flags=re.I)
                        self.section = None if not name or self.is_title(name) else line.text
                    heading = line
                    line.kind, line.section, line.placed = line.kind or "heading", self.section, True
                    continue
                heading = None
                if line.table:
                    flush()
                    out.append((self.unit, self.section, self.kind, line.text))
                    line.section, line.placed = self.section, True
                    continue
                split = INLINE_SOLUTION.search(line.text)
                if split and self.kind != "solution":
                    pending.append(line.text[:split.start()].strip())
                    flush()
                    self.start("solution")
                    pending.append(line.text[split.start():])
                else:
                    pending.append(line.text)
                line.kind, line.section, line.placed = line.kind or self.kind, self.section, True
            flush()
        for first, texts, kind in page.asides:
            before = [l.section for l in page.lines if l.number < first and l.placed]
            section = before[-1] if before else opening
            out.append((f"aside {page.number} {first}", section, kind, join_lines(texts, self.vocabulary)))
        return out


def split_long(paragraph):
    """Split a paragraph over the maximum at sentence ends, or at words if one sentence is too long."""
    pieces, current = [], []
    for sentence in SENTENCE_END.split(paragraph):
        words = sentence.split()
        if current and len(current) + len(words) > MAX_WORDS:
            pieces.append(" ".join(current))
            current = []
        while len(words) > MAX_WORDS:
            pieces.append(" ".join(words[:MAX_WORDS]))
            words = words[MAX_WORDS:]
        current += words
    return pieces + ([" ".join(current)] if current else [])


def split_table(table):
    """Split a long table between rows and repeat its first row, so every value keeps its label."""
    header, *rows = table.split("\n")
    pieces, current = [], [header]
    for row in rows:
        if len(current) > 1 and len("\n".join(current + [row]).split()) > MAX_WORDS:
            pieces.append("\n".join(current))
            current = [header]
        current.append(row)
    return pieces + ["\n".join(current)]


def chunk(segments):
    """Group paragraphs of one page. A passage never crosses a section, kind or numbered example."""
    passages, key, current, size = [], None, [], 0

    def flush():
        nonlocal size
        if current:
            passages.append((key[1], key[2], "\n\n".join(current)))
            current.clear()
        size = 0

    for unit, section, kind, paragraph in segments:
        if (unit, section, kind) != key:
            flush()
            key = (unit, section, kind)
        words = len(paragraph.split())
        split = split_table if "\n" in paragraph else split_long
        pieces = [paragraph] if words <= MAX_WORDS else split(paragraph)
        for piece in pieces:
            words = len(piece.split())
            if size >= MIN_WORDS or size + words > MAX_WORDS:
                flush()
            current.append(piece)
            size += words
    flush()
    return passages


def source_id(digest, page, text, occurrence):
    passage = hashlib.sha256(f"{occurrence}\n{text}".encode()).hexdigest()
    return f"{digest[:12]}-p{page:04d}-{passage[:12]}"


# --- Whole run ---------------------------------------------------------------------------------

def extract(pages, digest, metadata, language, synthetic, review=None):
    names = (metadata["title"], metadata["subject"], metadata["chapter"])
    strip_furniture(pages, names)
    for page in pages:
        check_page(page, language)
    readable = [page for page in pages if page.status == "ok"]
    for page in readable:
        number_lines(page)
    summary = apply_review(pages, review) if review else None
    pictured = [page for page in readable if "large_image_may_contain_text" in page.flags]
    if len(pictured) > 3 and len(pictured) > len(readable) / 2:
        for page in pictured:  # most pages have one, so it is the page background
            page.flags.remove("large_image_may_contain_text")
            page.flag("background_image")
    vocabulary = {word.casefold() for page in readable for block in page.blocks for line in block
                  for word in re.findall(r"\w+", line.text)}
    segmenter = Segmenter(body_size(readable), (metadata["title"], metadata["chapter"]), vocabulary,
                          language)
    records = []
    for page in pages:
        if page.status != "ok":
            if page.status != "blank":
                segmenter.gap()
            continue
        occurrences = Counter()
        for section, kind, text in chunk(segmenter.page(page)):
            occurrences[text] += 1
            record = dict(metadata, sourceId=source_id(digest, page.number, text, occurrences[text]),
                          section=section, pdfPage=page.number, printedPage=page.printed, language=language,
                          kind=kind, text=text, synthetic=synthetic)
            records.append({name: record[name] for name in FIELDS})
    if len({r["sourceId"] for r in records}) != len(records):
        raise ExtractError("Two passages produced the same sourceId. Nothing was written.")
    return (records, summary) if review else records


def to_jsonl(records):
    return "".join(json.dumps(record, ensure_ascii=False) + "\n" for record in records).encode("utf-8")


def size_distribution(records):
    sizes = sorted(len(record["text"].split()) for record in records)
    if not sizes:
        return {"passages": 0}
    return {
        "passages": len(sizes), "min": sizes[0], "median": statistics.median(sizes),
        "mean": round(statistics.mean(sizes), 1), "max": sizes[-1],
        "under100": sum(s < 100 for s in sizes), "from100to199": sum(100 <= s < 200 for s in sizes),
        "from200to300": sum(200 <= s <= 300 for s in sizes), "over300": sum(s > 300 for s in sizes),
    }


REVIEW_FREE = {"background_image", "printed_page_unknown", "pdf_page_label_differs", "rotated_text_excluded"}


def load_decisions(path, digest):
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if data["sha256"] != digest:
            raise ExtractError("The decisions file belongs to a different PDF.")
        decisions = data["decisions"]
        if not isinstance(decisions, list) or not all(isinstance(d, dict) for d in decisions):
            raise TypeError
    except (ValueError, KeyError, TypeError) as error:
        raise ExtractError(f"The decisions file is not valid: {error or type(error).__name__}") from error
    return decisions


def page_digest(records, number):
    return hashlib.sha256(to_jsonl([r for r in records if r["pdfPage"] == number])).hexdigest()


def approval(pages, records, reviewed, decisions):
    """Sort pages by a person's decision. Comparing a page with its picture is not an approval."""
    known, chosen = {page.number for page in pages}, {}
    for entry in decisions:
        where = f"Decision {json.dumps(entry, ensure_ascii=False)}"
        number, decision = entry.get("pdfPage"), entry.get("decision")
        if type(number) is not int or number not in known or number in chosen:
            raise ExtractError(f"{where}: pdfPage must be a page that was read, listed once.")
        if decision not in DECISIONS:
            raise ExtractError(f"{where}: decision must be one of {', '.join(DECISIONS)}.")
        needed = ["by", "recordsSha256"] + ([] if decision == "approved" else ["reason"])
        if missing := [key for key in needed if not isinstance(entry.get(key), str) or not entry[key].strip()]:
            raise ExtractError(f"{where}: missing {', '.join(missing)}.")
        filled = any(r["pdfPage"] == number for r in records)
        if decision == "approved" and (number not in reviewed or not filled):
            raise ExtractError(f"{where}: only a page in reviewedPages that has passages can be approved.")
        if decision == "blank" and filled:
            raise ExtractError(f"{where}: this page has passages.")
        chosen[number] = entry if entry["recordsSha256"] == page_digest(records, number) else {**entry, "decision": "stale"}
    groups = {name: [] for name in (*DECISIONS, "stale", "undecided")}
    for page in pages:
        groups[chosen.get(page.number, {"decision": "undecided"})["decision"]].append(page.number)
    return {"note": "Use only the pages under approved. stale means the page's passages changed after the decision.",
            "pages": groups, "decisions": [chosen[number] for number in sorted(chosen)]}


def build_report(source, digest, total, pages, records, files, review=None, decisions=()):
    reviewed = set(review["reviewedPages"]) if review else set()
    student = [r for r in records if r["kind"] != "solution"]
    solutions = [r for r in records if r["kind"] == "solution"]
    per_page = Counter(r["pdfPage"] for r in records)

    def vectors(count):
        return {str(d): count * d * FLOAT32_BYTES for d in DIMENSIONS}

    return {
        "source": {"file": source.name, "sha256": digest},
        "outputSha256": {name: hashlib.sha256(data).hexdigest() for name, data in files.items()},
        "approval": approval(pages, records, reviewed, decisions),
        "measured": {
            "pdfPages": total,
            "pagesRequested": len(pages),
            "pagesWithPassages": len(per_page),
            "missingPages": {status: [p.number for p in pages if p.status == status]
                             for status in ("image_only", "unreadable", "blank")},
            "readablePagesWithoutPassages": [p.number for p in pages if p.status == "ok" and not per_page[p.number]],
            "printedPageUnknown": [p.number for p in pages if p.printed is None],
            "pagesNeedingReview": [p.number for p in pages
                                   if p.number not in reviewed
                                   and (p.status not in ("ok", "blank") or set(p.flags) - REVIEW_FREE)],
            "passages": len(records),
            "passagesByKind": dict(sorted(Counter(r["kind"] for r in records).items())),
            "wordsPerStudentPassage": size_distribution(student),
            "wordsPerSolution": size_distribution(solutions),
            "jsonlBytes": {name: len(data) for name, data in files.items()},
        },
        "estimated": {
            "note": "Calculated as passages x dimensions x 4 bytes. No vectors were created. "
                    "Excludes text, identifiers, index and model.",
            "rawVectorBytesStudentPassages": vectors(len(student)),
            "rawVectorBytesAllPassages": vectors(len(records)),
        },
        **({"review": review} if review else {}),
        "sections": [{"pdfPage": page, "section": section}
                     for page, section in dict.fromkeys((r["pdfPage"], r["section"]) for r in records)],
        "pages": [{
            "pdfPage": p.number, "printedPage": p.printed, "pdfPageLabel": p.label, "status": p.status,
            "passages": per_page[p.number], "recordsSha256": page_digest(records, p.number),
            "comparedWithPicture": p.number in reviewed, "images": p.images, "superscriptsConverted": p.superscripts,
            "flags": p.flags, **({"error": p.error} if p.error else {}),
        } for p in pages],
    }


def outside_git(path, name):
    resolved = path.expanduser().resolve()
    for folder in (resolved, *resolved.parents):
        if (folder / ".git").exists():
            raise ExtractError(f"{name} is inside the Git checkout {folder}. Choose a path outside Git.")
    return resolved


def prepare_output(folder, overwrite):
    if folder.exists() and not folder.is_dir():
        raise ExtractError("--output must be a folder.")
    if folder.exists() and any(folder.iterdir()):
        if not overwrite:
            raise ExtractError(f"{folder} is not empty. Choose a new folder or pass --overwrite.")
        # Remove only files this tool writes, so no stale page survives a shorter rerun.
        own = [folder / name for name in ("passages.jsonl", "solutions.jsonl", "report.json")]
        for path in own + list((folder / "pages").glob("page-[0-9][0-9][0-9][0-9].txt")):
            path.unlink(missing_ok=True)
        for path in (folder / "review").glob("page-[0-9][0-9][0-9][0-9]*.*"):
            if path.suffix in (".txt", ".png"):
                path.unlink()
    (folder / "pages").mkdir(parents=True, exist_ok=True)


def page_range(value):
    match = re.fullmatch(r"(\d+)(?:-(\d+))?", value)
    if not match:
        raise argparse.ArgumentTypeError("use one-based PDF pages such as 5 or 5-20")
    return int(match[1]), int(match[2] or match[1])


def not_blank(value):
    if not value.strip():
        raise argparse.ArgumentTypeError("must not be blank")
    return value.strip()


def parse_args(argv):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--source", type=Path, required=True, help="PDF you are permitted to use, outside Git")
    parser.add_argument("--output", type=Path, required=True, help="folder for the results, outside Git")
    for name in ("title", "edition", "level", "subject", "chapter"):
        parser.add_argument(f"--{name}", type=not_blank, required=True)
    parser.add_argument("--language", choices=("en", "hi"), required=True)
    parser.add_argument("--pages", type=page_range, help="one-based PDF page range, for example 5-20")
    parser.add_argument("--synthetic", action="store_true", help="mark records as synthetic test data")
    parser.add_argument("--review", type=Path, help="JSON file of line edits, outside Git. See REVIEW.md")
    parser.add_argument("--decisions", type=Path, help="JSON file of page approvals, outside Git. See REVIEW.md")
    parser.add_argument("--review-files", action="store_true", help="also write numbered lines and page images")
    parser.add_argument("--overwrite", action="store_true", help="replace this tool's files in --output")
    return parser.parse_args(argv)


def main(argv=None):
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8")  # a Windows console may otherwise fail on Hindi
    args = parse_args(argv)
    try:
        source, output = outside_git(args.source, "--source"), outside_git(args.output, "--output")
        if not source.is_file():
            raise ExtractError(f"No file at {source}.")
        data = source.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        total, pages = read_pdf(data, args.pages)
        metadata = {name: getattr(args, name) for name in ("title", "edition", "level", "subject", "chapter")}
        review = load_review(outside_git(args.review, "--review"), digest) if args.review else None
        decisions = load_decisions(outside_git(args.decisions, "--decisions"), digest) if args.decisions else []
        records = extract(pages, digest, metadata, args.language, args.synthetic, review)
        records, summary = records if review else (records, None)
        files = {
            "passages.jsonl": to_jsonl([r for r in records if r["kind"] != "solution"]),
            "solutions.jsonl": to_jsonl([r for r in records if r["kind"] == "solution"]),
        }
        report = build_report(source, digest, total, pages, records, files, summary, decisions)
        prepare_output(output, args.overwrite)
        for name, content in files.items():
            (output / name).write_bytes(content)
        for page in pages:
            (output / "pages" / f"page-{page.number:04d}.txt").write_bytes(page.raw.encode("utf-8", "backslashreplace"))
        if args.review_files:
            write_review_files(data, pages, output / "review")
        (output / "report.json").write_bytes((json.dumps(report, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))
    except (ExtractError, OSError) as error:
        print(f"error: {error}", file=sys.stderr)
        return 2
    print(json.dumps({"measured": report["measured"], "approval": report["approval"]["pages"], "estimated": report["estimated"]}, ensure_ascii=False, indent=2))
    if not records:
        print("No passages were extracted. See report.json.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
