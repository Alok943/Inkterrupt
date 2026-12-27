"""Turn a saved Sarvam Parse response into page candidates that a person can review.

Offline and standard library only. Provider text is untrusted data: it is never rendered, and nothing
here decides that a page is correct. Passage splitting, kinds and source IDs come from extract.py.
"""

import hashlib
import json
import re
from collections import Counter
from html.parser import HTMLParser

try:
    from tools.textbook import extract as base
except ImportError:  # run as a script from this folder
    import extract as base

# Raise this when the output can change. Saved responses are reused, and old decisions become stale.
NORMALIZER_VERSION = 2

FURNITURE = {"header", "footer", "page-number", "folio"}
HEADINGS = {"headline", "sub-headline", "chapter-title", "section-title"}
# Parse writes a description of these. It is not text printed in the book.
VISUALS = {"image", "photograph", "chart", "diagram", "advertisement", "signature"}
LISTS = {"ordered-list", "unordered-list"}
BODY = {"paragraph", "quote", "formula", "sidebar", "footnote", "table-caption", "image-caption"} | LISTS

FORMULA = re.compile(r"[=×÷√^$\\⁰¹²³⁴-⁹⁺⁻₀-₉]|[-−–]\s?\d")
ANSWER_WORD = re.compile(r"\b(?:solutions?|answers?|ans)\b|हल|उत्तर", re.I)
# Parse writes a printed power as "s^-1". A decimal or fractional power is left as it is.
CARET = re.compile(r"\^(?:\{([+\-−–]?\d+)\}|([+\-−–]?\d+)(?!\d|[./]\d))")
NUMBER_ROW = re.compile(r"[+\-−–]?\d[\d.,]*(?:\s+[+\-−–]?\d[\d.,]*)+")
MARKUP = re.compile(r"</?[A-Za-z][^<>]*>")
SUBSCRIPTS = str.maketrans("0123456789+-−–=()", "₀₁₂₃₄₅₆₇₈₉₊₋₋₋₌₍₎")
CHECKS = {
    "text": "Compare every line with the picture.",
    "table": "Compare every row, column, sign and unit of each table with the picture.",
    "table_columns_uneven": "A table has rows of different lengths. Find the missing or extra cell.",
    "formula": "Compare every sign, exponent, fraction and unit with the picture.",
    "figure": "The page has a picture or a caption. Confirm that the text makes sense without it.",
    "boundaries": "Find where each example, exercise and worked answer really ends.",
    "footnote": "Confirm that the footnote is in a sensible place.",
    "markup": "Some text contains tags. Confirm that they are not part of a passage.",
    "characters": "Some letters look damaged. Compare each word with the picture.",
    "reading_order_gap": "The block numbers have a gap. Look for missing text.",
}


class TableReader(HTMLParser):
    """Reads one HTML table as rows of plain cells. Anything unusual sets `bad`."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows, self.caption, self.bad = [], "", False
        self.depth, self.cell, self.spans, self.pending = 0, None, (1, 1), {}
        self.raised, self.in_caption, self.skip = [], False, 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.skip += 1
        elif tag == "table":
            self.depth += 1
            self.bad |= self.depth > 1
        elif tag == "caption":
            self.in_caption = True
        elif tag == "tr":
            self._end_row()
            self.rows.append([])
        elif tag in ("td", "th"):
            self._end_cell()
            if not self.rows:
                self.bad = True
                return
            spans = [dict(attrs).get(name) or "1" for name in ("rowspan", "colspan")]
            if not all(re.fullmatch(r"[1-9]\d?", span) for span in spans):
                self.bad, spans = True, ["1", "1"]
            self.cell, self.spans = [], (int(spans[0]), int(spans[1]))
        elif tag in ("sup", "sub"):
            self.raised.append((tag, []))
        elif tag in ("br", "p", "div", "li"):
            self.handle_data(" ")

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self.skip = max(0, self.skip - 1)
        elif tag in ("td", "th"):
            self._end_cell()
        elif tag == "tr":
            self._end_row()
        elif tag == "caption":
            self.in_caption = False
        elif tag == "table":
            self._end_row()
            self.depth -= 1
        elif tag in ("sup", "sub") and self.raised:
            kind, parts = self.raised.pop()
            self.handle_data(raised_text("".join(parts), kind))

    def handle_data(self, data):
        if self.skip:
            return
        if self.raised:
            self.raised[-1][1].append(data)
        elif self.cell is not None:
            self.cell.append(data)
        elif self.in_caption:
            self.caption += data
        elif data.strip():
            self.bad = True  # words outside every cell would otherwise disappear

    def _fill(self):
        """Repeat cells that reach down from an earlier row."""
        row = self.rows[-1]
        while self.pending.get(len(row), (0, ""))[0]:
            left, text = self.pending[len(row)]
            self.pending[len(row)] = (left - 1, text)
            row.append(text)

    def _end_cell(self):
        if self.cell is None:
            return
        text, (down, across) = powers(base.clean("".join(self.cell))), self.spans
        self.cell = None
        for _ in range(across):
            self._fill()
            if down > 1:
                self.pending[len(self.rows[-1])] = (down - 1, text)
            self.rows[-1].append(text)

    def _end_row(self):
        if self.rows:
            self._end_cell()
            self._fill()


def raised_text(text, tag):
    """`s<sup>-1</sup>` must stay a power. Without this the unit would read "s-1"."""
    text = text.strip()
    if tag == "sup":
        return text.translate(base.SUPERSCRIPTS) if re.fullmatch(r"[\d+\-−–=()]+|n", text) else f"^({text})"
    return text.translate(SUBSCRIPTS) if re.fullmatch(r"[\d+\-−–=()]+", text) else f"_({text})"


def powers(text):
    return CARET.sub(lambda match: (match[1] or match[2]).translate(base.SUPERSCRIPTS), text)


def read_table(html):
    """Return (caption, rows), or None if the table cannot be read without guessing."""
    reader = TableReader()
    reader.feed(html)
    reader.close()
    rows = [row for row in reader.rows if any(row)]
    if reader.bad or reader.depth or reader.cell is not None or reader.raised or len(rows) < 2:
        return None
    return base.clean(reader.caption), rows


def digest(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest()


def whole(value):
    return type(value) is int  # True is not a page number


def _tag_name(tag):
    return re.sub(r"[\s_]+", "-", tag.strip().lower()) if isinstance(tag, str) else ""


def normalize(response, manifest, partial=False):
    """Map a Parse response to the original pages. Returns {pdfPage: page} for every manifest page.

    `problems` on a page mean its Parse text cannot be used. `checks` are what a reviewer must confirm.
    A problem with the set of pages holds the whole batch, because the mapping can no longer be trusted.
    """
    batch = ["batch_partially_completed"] if partial else []
    documents = response.get("documents") if isinstance(response, dict) else None
    returned = []
    if not isinstance(documents, list) or len(documents) != 1 or not isinstance(documents[0], dict):
        batch.append("expected_one_document")
    else:
        document = documents[0]
        returned = document.get("pages")
        if not isinstance(returned, list) or not all(isinstance(p, dict) for p in returned):
            returned = []
            batch.append("pages_unreadable")
        if document.get("partial") or document.get("status") not in (None, "completed"):
            batch.append("document_not_completed")
        if document.get("language") not in (None, manifest["language"]):
            batch.append("unexpected_language")
        if document.get("page_count") not in (None, len(manifest["pages"])):
            batch.append("unexpected_page_count")
    expected = {page["page_num"] for page in manifest["pages"]}
    numbers = Counter(p.get("page_num") for p in returned if whole(p.get("page_num")))
    if set(numbers) - expected or sum(numbers.values()) != len(returned):
        batch.append("unexpected_page")
    if any(count > 1 for count in numbers.values()):
        batch.append("duplicate_page")
    if expected - set(numbers):
        batch.append("missing_page")

    pages = {}
    for entry in manifest["pages"]:
        matches = [p for p in returned if whole(p.get("page_num")) and p["page_num"] == entry["page_num"]]
        page = {"page_num": entry["page_num"], "pdfPage": entry["pdfPage"], "printedPage": entry["printedPage"],
                "problems": list(batch), "checks": ["text"], "imageWidth": None, "imageHeight": None,
                "blocks": [], "excluded": []}
        if len(matches) == 1:
            _read_page(page, matches[0], manifest["record"]["language"])
        page["candidateSha256"] = digest([NORMALIZER_VERSION, page])
        pages[entry["pdfPage"]] = page
    return pages


def _read_page(page, source, language):
    def problem(name):
        if name not in page["problems"]:
            page["problems"].append(name)

    def check(name):
        if name not in page["checks"]:
            page["checks"].append(name)

    page["imageWidth"], page["imageHeight"] = source.get("image_width"), source.get("image_height")
    if source.get("status") not in (None, "completed"):
        problem("page_not_completed")
    blocks = source.get("blocks")
    if not isinstance(blocks, list) or not blocks or not all(isinstance(b, dict) for b in blocks):
        problem("no_blocks")
        return
    orders = [b.get("reading_order") for b in blocks]
    if not all(whole(order) for order in orders):
        problem("reading_order_missing")
    elif len(set(orders)) != len(orders):
        problem("reading_order_ambiguous")
    else:
        blocks = sorted(blocks, key=lambda b: b["reading_order"])
        if max(orders) - min(orders) + 1 != len(orders) or min(orders) > 1:
            check("reading_order_gap")

    for source_block in blocks:
        tag, text = _tag_name(source_block.get("layout_tag")), source_block.get("text")
        block = {"order": source_block.get("reading_order"), "blockId": source_block.get("block_id"),
                 "layoutTag": source_block.get("layout_tag"), "role": tag, "text": text, "parts": [],
                 "coordinates": source_block.get("coordinates"), "bboxNorm": source_block.get("bbox_norm")}
        page["blocks"].append(block)
        if tag in VISUALS or tag in FURNITURE:
            page["excluded"].append(block["order"])
            if tag in VISUALS:
                check("figure")
            continue
        if not isinstance(text, str) or not text.strip():
            problem("block_text_missing")
            continue
        if tag == "table" or re.search(r"<table\b", text, re.I):
            table = read_table(text)
            check("table")
            if table is None:
                problem("table_unreadable")
                continue
            caption, rows = table
            if len({len(row) for row in rows}) > 1:
                check("table_columns_uneven")
            block["role"] = "table"
            block["parts"] = [caption] * bool(caption) + ["\n".join(" | ".join(row) for row in rows)]
        elif tag in HEADINGS or tag in BODY:
            block["parts"] = split_block(text, tag)
            if sum(bool(NUMBER_ROW.fullmatch(part)) for part in block["parts"]) > 1:
                check("table")
            if tag == "footnote":
                check("footnote")
            if tag == "sidebar":
                check("boundaries")
            if tag == "image-caption":
                check("figure")
            if MARKUP.search(text):
                check("markup")
        else:
            problem("unknown_layout_tag")
            continue
        if tag == "formula" or any(FORMULA.search(part) for part in block["parts"]):
            check("formula")
    if not any(block["parts"] for block in page["blocks"]):
        problem("no_text")
        return
    text = " ".join(" ".join(part for block in page["blocks"] for part in block["parts"]).split())
    probe = base.Page(page["pdfPage"])
    base._check_characters(probe, text, text.split(), language)
    if probe.status != "ok":
        problem("characters_unreadable")
    elif probe.flags:
        check("characters")
    if not page["problems"]:
        segments, flags = _segment(page, language, None, {})
        if flags or ANSWER_WORD.search(text) or any(kind in ("solution", "example") for _, _, kind, _, _ in segments):
            check("boundaries")


def split_block(text, tag):
    """Paragraphs of one block. A label such as "Solution" starts a new one, and a label alone on its
    line stays alone. Without that a worked answer could stay joined to its question."""
    parts = []
    for paragraph in re.split(r"\n\s*\n", text):
        lines = [line for raw in paragraph.split("\n") if (line := powers(base.clean(raw)))]
        numeric = [bool(NUMBER_ROW.fullmatch(line)) for line in lines]
        # A small table can arrive as plain lines. Its rows, and the line above them, stay apart.
        rows = {n for n, row in enumerate(numeric) if row or numeric[n + 1:n + 2] == [True]} if sum(numeric) > 1 else set()
        rows |= {n + 1 for n, row in enumerate(numeric) if row and rows}
        joined = []
        for number, line in enumerate(lines):
            alone = joined and any(pattern.fullmatch(joined[-1][-1]) for _, pattern in base.CUES)
            if joined and not alone and number not in rows and tag not in LISTS and not base.find_cue(base.Line(line), True):
                joined[-1].append(line)
            else:
                joined.append([line])
        vocabulary = {word.casefold() for word in re.findall(r"\w+", text)}
        parts += [base.join_lines(group, vocabulary) for group in joined]
    return parts


def _lines(block):
    """One extractor line for each part. Headings get their size from the provider's tag."""
    for index, part in enumerate(block["parts"]):
        table = block["role"] == "table" and index == len(block["parts"]) - 1
        line = base.Line(part, table=table, plain=table or block["role"] == "formula")
        if block["role"] in HEADINGS:
            line.size, line.bold = 16.0, True
            line.title = not base.find_cue(line, True)
        yield line


def _segment(page, language, opening, starts, names=()):
    """Run the extractor's own segmenter. Returns segments with block numbers, and its flags.

    Unit 0 is text before the first heading or label. Its kind depends on the page before.
    """
    segmenter = base.Segmenter(11.0, names, set(), language)
    if opening:
        segmenter.kind, segmenter.section = opening["kind"], opening.get("section")
    segments, flags = [], []
    for block in page["blocks"]:
        for index, line in enumerate(_lines(block)):
            if index == 0 and block["order"] in starts:
                line.start, line.title = starts[block["order"]], False
            part = base.Page(page["pdfPage"], ordered=[[line]])
            for unit, section, kind, text in segmenter.page(part):
                segments.append((unit, section, kind, text, block["order"]))
            flags += [flag for flag in part.flags if flag not in flags]
    return segments, flags


def build_records(page, manifest, opening=None, starts=None, printed=None):
    """Split an accepted page. Returns (records, block numbers by sourceId, quarantined text).

    `opening` is the reviewer's kind and section for text before the first heading. Without it that text
    is quarantined, since it can be the end of a worked answer.
    """
    record = manifest["record"]
    segments, _ = _segment(page, record["language"], opening, starts or {}, (record["title"], record["chapter"]))
    held = [{"pdfPage": page["pdfPage"], "block": block, "reason": "opening_context_unknown", "text": text}
            for unit, _, _, text, block in segments if unit == 0 and not opening]
    kept = [segment for segment in segments if segment[0] != 0 or opening]
    # chunk() keeps the order of paragraphs, so its pieces can be matched to blocks one by one.
    pieces = []
    for _, _, _, text, block in kept:
        split = base.split_table if "\n" in text else base.split_long
        pieces += [block] * (1 if len(text.split()) <= base.MAX_WORDS else len(split(text)))
    pieces = iter(pieces)
    records, blocks, seen = [], {}, Counter()
    for section, kind, text in base.chunk([segment[:4] for segment in kept]):
        seen[text] += 1
        source_id = base.source_id(manifest["sourceSha256"], page["pdfPage"], text, seen[text])
        values = dict(record, sourceId=source_id, section=section, pdfPage=page["pdfPage"],
                      printedPage=printed, kind=kind, text=text)
        records.append({name: values[name] for name in base.FIELDS})
        blocks[source_id] = sorted({next(pieces) for _ in text.split("\n\n")})
    return records, blocks, held


def ends_in_solution(page, manifest, opening=None, starts=None):
    segments, _ = _segment(page, manifest["record"]["language"], opening, starts or {})
    return bool(segments) and segments[-1][2] == "solution"
