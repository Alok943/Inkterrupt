"""Offline checks for tools/textbook/extract.py. All text is synthetic.

PDF checks run the CLI under a Python that already has PyMuPDF: TEXTBOOK_PYTHON, this Python, or
`python` on PATH. The project environment needs no new package. Without one they are skipped.
"""

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

from tools.textbook import extract as tool

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / "tools" / "textbook"
ENV = {**os.environ, "PYTHONDONTWRITEBYTECODE": "1", "PYTHONUTF8": "1"}
HINDI = "साइकिल सवार 20 सेकंड में 40 मीटर दूरी तय करता है। चाल 2 m s⁻¹ है। प्रश्न ग्राफ़ पर है।"


def pdf_python():
    for candidate in (os.environ.get("TEXTBOOK_PYTHON"), sys.executable, shutil.which("python")):
        if candidate and subprocess.run([candidate, "-c", "import pymupdf"], capture_output=True).returncode == 0:
            return candidate
    return None


PYTHON = pdf_python()
needs_pdf = pytest.mark.skipif(PYTHON is None, reason="no Python with PyMuPDF; set TEXTBOOK_PYTHON")


def run(script, *args):
    return subprocess.run([PYTHON, str(FOLDER / script), *map(str, args)], capture_output=True,
                          text=True, encoding="utf-8", env=ENV, cwd=ROOT)


class Result:
    def __init__(self, folder, process):
        self.folder, self.process = folder, process
        self.passages = self.read("passages.jsonl")
        self.solutions = self.read("solutions.jsonl")
        self.report = json.loads((folder / "report.json").read_text(encoding="utf-8"))
        self.measured = self.report["measured"]

    def read(self, name):
        return [json.loads(line) for line in (self.folder / name).read_text(encoding="utf-8").splitlines()]

    def flags(self, page):
        return self.report["pages"][page - 1]["flags"]


def cli(source, output, *extra, language="en"):
    return run("extract.py", "--source", source, "--output", output, "--title", "Synthetic Science",
               "--edition", "Synthetic demo", "--level", "9", "--subject", "Science", "--chapter", "Motion",
               "--language", language, "--synthetic", *extra)


@pytest.fixture
def make(tmp_path):
    def build(spec=None, name="source.pdf"):
        args = []
        if spec is not None:
            path = tmp_path / "spec.json"
            path.write_text(json.dumps(spec), encoding="utf-8")
            args = ["--spec", path]
        made = run("make_fixture.py", tmp_path / name, *args)
        assert made.returncode == 0, made.stderr
        return tmp_path / name

    def go(spec=None, *extra, language="en"):
        process = cli(build(spec), tmp_path / "out", *extra, language=language)
        assert process.returncode in (0, 1), process.stderr
        return Result(tmp_path / "out", process)

    go.build = build
    return go


def body(*paragraphs, **page):
    return {"items": [["body", text] for text in paragraphs], **page}


PLAIN = "The rider keeps a steady pace and the clock advances during the whole ride."


# --- Through the real CLI and a real PDF ---------------------------------------------------------

@needs_pdf
def test_demo_has_exact_shape_sections_and_separate_solution(make):
    result = make()
    example = json.loads((ROOT / "docs" / "reference-example.json").read_text(encoding="utf-8"))
    for record in result.passages + result.solutions:
        assert list(record) == list(example)
        assert record["synthetic"] is True and record["level"] == "9"
    assert [(r["section"], r["pdfPage"], r["printedPage"], r["kind"]) for r in result.passages] == [
        ("4.1 Watching a cyclist", 1, "41", "explanation"),
        ("4.1 Watching a cyclist", 1, "41", "example"),
        ("4.2 Waiting at the gate", 2, "42", "explanation"),
        ("Exercises", 2, "42", "exercise"),
    ]
    assert "3 m s⁻¹" in result.passages[0]["text"]
    assert [r["kind"] for r in result.solutions] == ["solution"]
    assert "2 m s⁻¹" in result.solutions[0]["text"]
    assert "2 m s⁻¹" not in (result.folder / "passages.jsonl").read_text(encoding="utf-8")
    assert result.measured["pagesNeedingReview"] == []


@needs_pdf
def test_repeat_run_is_byte_identical_and_ids_ignore_file_name(make, tmp_path):
    first = make()
    copy = tmp_path / "renamed.pdf"
    shutil.copyfile(tmp_path / "source.pdf", copy)
    assert cli(copy, tmp_path / "again").returncode == 0
    for name in ("passages.jsonl", "solutions.jsonl", "pages/page-0001.txt"):
        assert (first.folder / name).read_bytes() == (tmp_path / "again" / name).read_bytes()
    assert cli(tmp_path / "source.pdf", tmp_path / "third").returncode == 0
    assert (first.folder / "report.json").read_bytes() == (tmp_path / "third" / "report.json").read_bytes()


@needs_pdf
def test_ids_are_unique_even_for_repeated_text(make):
    result = make([{"items": [["bold", "Example 1"], ["body", PLAIN], ["bold", "Example 1"], ["body", PLAIN]]},
                   {"items": [["bold", "Example 1"], ["body", PLAIN]]}])
    ids = [r["sourceId"] for r in result.passages]
    assert len({r["text"] for r in result.passages}) == 1
    assert len(ids) == len(set(ids)) == 3


@needs_pdf
def test_hindi_text_and_digits_survive(make):
    result = make([body(HINDI, footer="४१")], language="hi")
    assert result.passages[0]["text"] == HINDI
    assert result.passages[0]["language"] == "hi"
    assert result.passages[0]["printedPage"] == "४१"
    assert HINDI.split()[0] in (result.folder / "passages.jsonl").read_text(encoding="utf-8")  # not \\u escaped


@needs_pdf
def test_damaged_hindi_is_withheld_not_repaired(make):
    result = make([{"items": [["shaped", HINDI]]}, body(HINDI)], language="hi")
    assert result.measured["missingPages"]["unreadable"] == [1]
    assert "unmapped_characters" in result.flags(1)
    assert [r["pdfPage"] for r in result.passages] == [2]
    raw = (result.folder / "pages" / "page-0001.txt").read_text(encoding="utf-8")
    assert "\ufffd" in raw and not any("\u0180" <= c <= "\u02af" for c in raw)  # no invented letters


@needs_pdf
def test_missing_page_number_stays_null(make):
    result = make([body(PLAIN, footer="7"), body(PLAIN + " It ends."), body(PLAIN + " It stops.", footer="9")])
    assert [r["printedPage"] for r in result.passages] == ["7", None, "9"]
    assert result.measured["printedPageUnknown"] == [2]


@needs_pdf
def test_image_only_page_is_reported_and_clears_the_section(make):
    result = make([{"items": [["heading", "4.1 Starting"], ["body", PLAIN]]}, {"image": True, "footer": "8"},
                   body(PLAIN)])
    assert result.measured["missingPages"] == {"image_only": [2], "unreadable": [], "blank": []}
    assert result.measured["pagesNeedingReview"] == [2]
    assert [(r["pdfPage"], r["section"]) for r in result.passages] == [(1, "4.1 Starting"), (3, None)]


@needs_pdf
def test_only_images_exits_nonzero_with_a_report(make):
    result = make([{"image": True}])
    assert result.process.returncode == 1
    assert result.passages == result.solutions == []


@needs_pdf
def test_hidden_ocr_layer_is_withheld(make):
    result = make([body(PLAIN, image=True, hidden=True)])
    assert result.measured["missingPages"]["unreadable"] == [1]
    assert set(result.flags(1)) == {"hidden_text_layer_probably_ocr", "printed_page_unknown"}


@needs_pdf
def test_solution_stays_separate_across_pages_and_inline(make):
    result = make([
        {"items": [["bold", "Example 1"], ["body", "Find the speed. Solution: It is 41 m s⁻¹."]]},
        {"items": [["body", "The same answer is 42 m s⁻¹."], ["heading", "4.3 Next idea"], ["body", PLAIN]]},
    ])
    assert "41" in result.solutions[0]["text"] and "42" in result.solutions[1]["text"]
    assert all("m s⁻¹" not in r["text"] for r in result.passages)
    assert result.passages[-1]["kind"] == "explanation"
    assert "solution_continues_from_earlier_page" in result.flags(2)


@needs_pdf
def test_only_small_raised_text_becomes_superscript(make):
    result = make([{"items": [["bullet", "The distance and direction of an object (n = 5)"],
                              ["raised", "Speed is 5 m s|–1| here."], ["raised", "It is the 5|th| ride."]]}])
    text = " ".join(r["text"] for r in result.passages)
    assert "The distance and direction of an object (n = 5)" in text
    assert "5 m s⁻¹ here." in text and "5th ride" in text


@needs_pdf
def test_columns_read_left_then_right_and_watermark_is_excluded(make):
    result = make([{"items": [["left", "Left one starts here."], ["right", "Right one starts here."],
                              ["left", "Left two ends here."], ["right", "Right two ends here."],
                              ["rotated", "not to be copied"]]}])
    text = result.passages[0]["text"]
    assert text.split("\n\n") == ["Left one starts here.", "Left two ends here.", "Right one starts here.",
                                  "Right two ends here."]
    assert {"column_order_inferred", "rotated_text_excluded"} <= set(result.flags(1))


@needs_pdf
def test_chunks_stay_on_a_page_and_near_target(make):
    paragraphs = [" ".join([f"Ride {n} covers the lane at a steady pace."] * 10) for n in range(9)]
    result = make([body(*paragraphs[:5]), body(*paragraphs[5:])])
    words = [len(r["text"].split()) for r in result.passages]
    assert sum(words) == 9 * 90
    assert max(words) <= 300
    assert words == [270, 180, 270, 90]
    assert result.measured["wordsPerStudentPassage"]["from200to300"] == 2


@needs_pdf
def test_report_counts_match_files_and_estimates_are_separate(make):
    result = make()
    for name, size in result.measured["jsonlBytes"].items():
        assert size == (result.folder / name).stat().st_size
    assert result.measured["passages"] == len(result.passages) + len(result.solutions) == 5
    assert result.report["estimated"]["rawVectorBytesStudentPassages"] == {"384": 4 * 1536, "768": 4 * 3072}
    assert "vector" not in json.dumps(result.measured).lower()


@needs_pdf
def test_page_range_keeps_pdf_numbers(make):
    result = make(None, "--pages", "2")
    assert {r["pdfPage"] for r in result.passages} == {2}
    assert result.measured["pdfPages"] == 2 and result.measured["pagesRequested"] == 1


@needs_pdf
def test_paths_inside_git_and_accidental_overwrite_are_refused(make, tmp_path):
    source = make.build()
    inside = ROOT / "tools" / "textbook" / "should-not-exist"
    refused = cli(source, inside)
    assert refused.returncode == 2 and "inside the Git checkout" in refused.stderr and not inside.exists()
    out = tmp_path / "out"
    assert cli(source, out).returncode == 0
    note = out / "my-notes.txt"
    note.write_text("keep", encoding="utf-8")
    assert "not empty" in cli(source, out).stderr
    assert cli(source, out, "--overwrite", "--pages", "2").returncode == 0
    assert note.read_text(encoding="utf-8") == "keep"
    assert [p.name for p in (out / "pages").iterdir()] == ["page-0002.txt"]


@needs_pdf
def test_file_that_is_not_a_pdf_gives_a_clear_error(tmp_path):
    source = tmp_path / "note.pdf"
    source.write_text("plain text", encoding="utf-8")
    result = cli(source, tmp_path / "out")
    assert result.returncode == 2 and result.stderr.startswith("error:") and "Traceback" not in result.stderr


@needs_pdf
def test_review_moves_text_out_of_a_solution_and_refuses_invented_text(make, tmp_path):
    first = make(None, "--review-files")
    listing = (first.folder / "review" / "page-0001.txt").read_text(encoding="utf-8").splitlines()
    assert (first.folder / "review" / "page-0001.png").stat().st_size > 0
    answer = next(int(line[:3]) for line in listing if "2 m s⁻¹" in line)
    note = tmp_path / "review.json"

    def rerun(*edits, sha=first.report["source"]["sha256"]):
        note.write_text(json.dumps({"sha256": sha, "reviewedPages": [1], "edits": edits}), encoding="utf-8")
        return cli(tmp_path / "source.pdf", first.folder, "--overwrite", "--review", note)

    edit = {"pdfPage": 1, "lines": str(answer)}
    assert rerun({**edit, "action": "start", "kind": "explanation"}).returncode == 0
    result = Result(first.folder, None)
    assert "2 m s⁻¹" not in result.solutions[0]["text"] and any("2 m s⁻¹" in r["text"] for r in result.passages)
    assert rerun({**edit, "action": "formula", "text": "Speed = (12 m ÷ 6 s) = 2 m s⁻¹"}).returncode == 0
    for bad in ("Speed = 12 m ÷ 6 s = 3 m s⁻¹", "Speed = 12 m ÷ 6 s = 2 m s¹"):
        refused = rerun({**edit, "action": "formula", "text": bad})
        assert refused.returncode == 2 and "reuse exactly" in refused.stderr
    assert "different PDF" in rerun(sha="0" * 64).stderr
    assert "lines 1-" in rerun({"pdfPage": 1, "lines": "999", "action": "drop"}).stderr


# --- Rules that need no PDF reader ---------------------------------------------------------------

def page(number, *lines, **values):
    return tool.Page(number, blocks=[[line] for line in lines], **values)


def footer(text):
    return tool.Line(text, y0=810, y1=822)


def test_printed_number_needs_direct_consistent_evidence():
    pages = [page(1, footer("MOTION 98")), page(2, footer("99")), page(3, footer("8")), page(4, footer("101")),
             page(5, footer("Rider 3 of 5")), page(6, footer("103"), footer("7"))]
    tool.strip_furniture(pages, ["Motion"])
    assert [p.printed for p in pages] == ["98", "99", None, "101", None, "103"]
    assert "7" in [l.text for b in pages[5].blocks for l in b]  # a stray number stays in the text
    assert "inconsistent_printed_page_number" in pages[2].flags
    unclear = [page(1, footer("103"), footer("7"))]  # no other page shows which number is right
    tool.strip_furniture(unclear, [])
    assert unclear[0].printed is None and "conflicting_printed_page_numbers" in unclear[0].flags


def test_unit_and_chapter_numbers_are_not_printed_pages():
    big = tool.Line("8", size=40, y0=20, y1=60)
    pages = [page(1, footer("Unit 1"), tool.Line(PLAIN)), page(12, footer("Unit 2"), tool.Line(PLAIN)),
             page(21, footer("Unit 3"), tool.Line(PLAIN)), page(22, big, tool.Line(PLAIN)),
             page(23, footer("SCIENCE 9"), tool.Line(PLAIN))]
    tool.strip_furniture(pages, ["Science"])
    assert [p.printed for p in pages] == [None] * 5


def test_pdf_label_is_never_used_as_a_printed_number():
    pages = [page(1, tool.Line(PLAIN), label="xii")]
    tool.strip_furniture(pages, [])
    assert pages[0].printed is None


@pytest.mark.parametrize("text,kind", [
    ("Solution: 5 m", "solution"), ("Ans. 5 m", "solution"), ("हल : 5 m", "solution"), ("उत्तर", "solution"),
    ("Answers to Exercises", "solution"), ("Example 8.1 A bus moves", "example"), ("उदाहरण 8.1", "example"),
    ("Exercise 8.2", "exercise"), ("Revise, Reflect, Refine", "exercise"), ("प्रश्नावली 1", "exercise"),
    ("Solution of salt in water conducts.", None), ("Answer the following.", None),
    ("उत्तर-पूर्व दिशा में", None), ("Examples help us.", None), ("Questions arise when we look.", None),
])
def test_cues(text, kind):
    assert tool.find_cue(tool.Line(text), first=True) == kind


def test_wrapped_word_is_not_a_solution_heading():
    assert tool.find_cue(tool.Line("Answer"), first=False) is None


def test_summary_ends_an_exercise_and_plain_prose_in_one_is_flagged():
    def kinds(*texts):
        checked = page(1, *(tool.Line(t, y0=100 + 20 * n, y1=112 + 20 * n) for n, t in enumerate(texts)))
        return [s[2] for s in tool.Segmenter(11, [], set()).page(checked)], checked.flags

    assert kinds("Questions", "1. How far?", "What you have learnt", PLAIN) == (
        ["exercise", "exercise", "explanation"], [])
    assert kinds("Questions", "1. How far?", PLAIN)[1] == ["exercise_extent_inferred"]


def test_split_chapter_title_and_picture_text_are_not_sections():
    segmenter = tool.Segmenter(11, ["Describing Motion Around Us"], set(), "en")
    sections = []
    for number, text in enumerate(["Describing Motion", "Around Us", "Motion Graphs", "गति सीमा"]):
        lines = page(number + 1, tool.Line(text, size=20), tool.Line(PLAIN, y0=140, y1=152))
        sections.append(segmenter.page(lines)[-1][1])
    assert sections == [None, None, "Motion Graphs", "Motion Graphs"]


def test_background_image_on_most_pages_is_not_a_warning():
    pages = [page(n, tool.Line(f"{PLAIN} Page part {n}."), raw=PLAIN, images=1, image_share=1.0) for n in range(1, 6)]
    tool.extract(pages, "0" * 64, dict.fromkeys(("title", "edition", "level", "subject", "chapter"), "x"), "en", True)
    assert all("background_image" in p.flags and "large_image_may_contain_text" not in p.flags for p in pages)


def test_review_drop_and_aside_do_not_change_the_running_kind():
    checked = page(1, *(tool.Line(t, y0=100 + 20 * n, y1=112 + 20 * n) for n, t in enumerate(
        ["Example 1", "A bus moves.", "Fig label", "Side note text", "The bus stops."])))
    tool.number_lines(checked)
    summary = tool.apply_review([checked], {"reviewedPages": [1], "edits": [
        {"pdfPage": 1, "lines": "3", "action": "drop"}, {"pdfPage": 1, "lines": "4", "action": "aside"}]})
    segmenter = tool.Segmenter(11, [], set())
    assert [(s[2], s[3]) for s in segmenter.page(checked)] == [
        ("example", "Example 1"), ("example", "A bus moves."), ("example", "The bus stops."),
        ("explanation", "Side note text")]
    assert segmenter.kind == "example" and summary["dropped"] == [{"pdfPage": 1, "text": "Fig label"}]


def test_review_aside_keeps_its_own_section_and_formula_is_never_a_heading():
    checked = page(1, *(tool.Line(t, size=s, y0=100 + 30 * n, y1=112 + 30 * n) for n, (t, s) in enumerate(
        [("First idea", 16), (PLAIN, 11), ("Side note", 11), ("average speed = d", 16), ("t", 11),
         ("Second idea", 16), (PLAIN, 11)])))
    tool.number_lines(checked)
    tool.apply_review([checked], {"reviewedPages": [], "edits": [
        {"pdfPage": 1, "lines": "3", "action": "aside", "kind": "exercise"},
        {"pdfPage": 1, "lines": "4-5", "action": "formula", "text": "average speed = (d) ÷ (t)"}]})
    out = [(s[1], s[2], s[3]) for s in tool.Segmenter(11, [], set()).page(checked)]
    assert ("First idea", "explanation", "average speed = (d) ÷ (t)") in out
    assert out[-1] == ("First idea", "exercise", "Side note")


@pytest.mark.parametrize("text,allowed", [("a distance of 2πR", True), ("a distance of 3πR", False),
                                          ("a distance of 2R", False), ("a distance of 2xR", False)])
def test_review_can_add_only_listed_symbols_and_logs_them(text, allowed):
    checked = page(1, tool.Line("a distance of 2 R"))
    tool.number_lines(checked)
    review = {"reviewedPages": [], "edits": [{"pdfPage": 1, "lines": "1", "action": "symbol", "text": text}]}
    if allowed:
        assert tool.apply_review([checked], review)["symbolsAddedCheckByHand"][0]["to"] == text
    else:
        with pytest.raises(tool.ExtractError):
            tool.apply_review([checked], review)


@pytest.mark.parametrize("text", ["a distance of 21πR", "a distance of πR 12", "distance a of 12πR"])
def test_symbol_edit_cannot_reorder_the_line(text):
    checked = page(1, tool.Line("a distance of 12 R"))
    tool.number_lines(checked)
    edit = {"pdfPage": 1, "lines": "1", "action": "symbol", "text": text}
    with pytest.raises(tool.ExtractError, match="same order"):
        tool.apply_review([checked], {"reviewedPages": [], "edits": [edit]})


def record(number, text="Text"):
    return {"pdfPage": number, "kind": "explanation", "text": text}


def decide(number, decision, records, **extra):
    return {"pdfPage": number, "decision": decision, "by": "tester", "reason": "checked",
            "recordsSha256": tool.page_digest(records, number)} | extra


def test_compared_pages_stay_undecided_until_someone_decides():
    pages, records = [page(n) for n in (1, 2, 3, 4)], [record(1), record(2), record(4)]
    groups = tool.approval(pages, records, {1, 2, 3, 4}, [])["pages"]
    assert groups["undecided"] == [1, 2, 3, 4] and groups["approved"] == []
    made = [decide(1, "approved", records), decide(2, "needs_visual", records), decide(3, "blank", records)]
    groups = tool.approval(pages, records, {1, 2, 3, 4}, made)["pages"]
    assert (groups["approved"], groups["needs_visual"], groups["blank"], groups["undecided"]) == ([1], [2], [3], [4])
    changed = tool.approval(pages, [record(1, "Changed"), record(2), record(4)], {1, 2, 3, 4}, made)["pages"]
    assert changed["approved"] == [] and changed["stale"] == [1]


@pytest.mark.parametrize("entry", [
    {"pdfPage": 9}, {"decision": "fine"}, {"by": " "}, {"recordsSha256": None},
    {"decision": "blocked", "reason": ""}, {"decision": "blank"}, {"pdfPage": 2}, {"pdfPage": 3},
])
def test_doubtful_decisions_stop_the_run(entry):
    # Page 2 was not compared with its picture. Page 3 has no passages.
    records = [record(1), record(2)]
    with pytest.raises(tool.ExtractError):
        tool.approval([page(1), page(2), page(3)], records, {1, 3}, [decide(1, "approved", records) | entry])


def test_decisions_file_reaches_the_report(make, tmp_path):
    source, folder = make.build([body(PLAIN)]), tmp_path / "decided"
    assert cli(source, folder).returncode == 0
    first = json.loads((folder / "report.json").read_text(encoding="utf-8"))
    assert first["approval"]["pages"]["undecided"] == [1]
    review, decisions = tmp_path / "review.json", tmp_path / "decisions.json"
    digest = first["source"]["sha256"]
    review.write_text(json.dumps({"sha256": digest, "reviewedPages": [1], "edits": []}), encoding="utf-8")
    entry = {"pdfPage": 1, "decision": "approved", "by": "tester", "recordsSha256": first["pages"][0]["recordsSha256"]}
    decisions.write_text(json.dumps({"sha256": digest, "decisions": [entry]}), encoding="utf-8")
    done = cli(source, folder, "--review", str(review), "--decisions", str(decisions), "--overwrite")
    assert done.returncode == 0, done.stderr
    assert json.loads((folder / "report.json").read_text(encoding="utf-8"))["approval"]["pages"]["approved"] == [1]
    decisions.write_text(json.dumps({"sha256": "0" * 64, "decisions": []}), encoding="utf-8")
    assert cli(source, folder, "--decisions", str(decisions), "--overwrite").returncode == 2


def segment(checked, edits=(), names=()):
    tool.number_lines(checked)
    tool.apply_review([checked], {"reviewedPages": [], "edits": [{"pdfPage": 1, **e} for e in edits]})
    return [(s[1], s[2], s[3]) for s in tool.Segmenter(11, names, set()).page(checked)]


def column(*rows):
    return page(1, *(tool.Line(t, size=s, bold=b, y0=100 + 15 * n, y1=111 + 15 * n) for n, (t, s, b) in enumerate(rows)))


def test_activity_label_starts_an_exercise_and_keeps_the_section():
    rows = [("2.4 Cells grow", 16, True), (PLAIN, 11, False), ("Activity 2.5: Let us try", 14, True), ("1. Take a jar.", 11, False)]
    expected = [("2.4 Cells grow", "explanation", PLAIN), ("2.4 Cells grow", "exercise", "Activity 2.5: Let us try"),
                ("2.4 Cells grow", "exercise", "1. Take a jar.")]
    assert segment(column(*rows)) == expected
    assert segment(column(*rows), [{"lines": "4", "action": "start", "kind": "exercise"}]) == expected


def test_heading_over_two_lines_and_heading_edit():
    rows = [("3.4 How do tissues", 11.5, True), ("respond?", 11.5, True), (PLAIN, 11, False), ("Nucleus of a cell", 11, True), ("It is round.", 11, False)]
    assert segment(column(*rows))[0][0] == "3.4 How do tissues respond?"
    assert segment(column(*rows), [{"lines": "4", "action": "heading"}])[-1] == ("Nucleus of a cell", "explanation", "It is round.")


def test_answer_key_labels_never_leave_the_solution():
    out = segment(column(("Answer Key", 20, True), ("Chapter 2", 14, True), ("Revise, Reflect, Refine", 11, True), ("2. (iii)", 11, False),
                         ("Example 3", 11, True), ("Chapter 3", 14, True), ("1. (i)", 11, False)))
    assert {kind for _, kind, _ in out} == {"solution"}
    assert out[-1] == ("Answer Key, Chapter 3", "solution", "1. (i)")


def test_table_edit_orders_cells_and_can_hold_a_formula():
    cells = [("Salt", 11, True), ("A", 11, False), ("Solution", 11, True), ("1", 11, False), ("2", 11, False), ("After it.", 11, False)]
    out = segment(column(*cells), [{"rows": ["1,3", "2,4"], "action": "table"}, {"lines": "4-5", "action": "formula", "text": "(1) ÷ (2)"}])
    assert [o[2] for o in out] == ["Salt | Solution\nA | (1) ÷ (2)", "After it."]
    out = segment(column(*cells), [{"rows": ["1,3,5", "2,,4"], "action": "table"}])
    assert out[0][2] == "Salt | Solution | 2\nA |  | 1"
    with pytest.raises(tool.ExtractError):
        segment(column(*cells), [{"rows": ["1,3", "2,3"], "action": "table"}])


def test_formula_logs_an_added_root_and_refuses_other_new_signs():
    def review(text):
        checked = page(1, tool.Line("v = 2gh"))
        tool.number_lines(checked)
        return tool.apply_review([checked], {"reviewedPages": [], "edits": [
            {"pdfPage": 1, "lines": "1", "action": "formula", "text": text}]})["symbolsAddedCheckByHand"]
    assert review("v = (2gh)") == [] and review("v = √(2gh)")[0]["to"] == "v = √(2gh)"
    with pytest.raises(tool.ExtractError):
        review("v = 2gh!")


def test_aside_after_a_formula_keeps_its_section():
    rows = [("1.1 Speed", 16, True), ("v = d", 11, False), ("t", 11, False), ("Side note", 11, False)]
    out = segment(column(*rows), [{"lines": "2-3", "action": "formula", "text": "v = (d) ÷ (t)"}, {"lines": "4", "action": "aside"}])
    assert out[-1] == ("1.1 Speed", "explanation", "Side note")


@pytest.mark.parametrize("text,font,expected", [("\uf050", "Wingdings2", "✓"), ("\uf04f", "ABC+Wingdings2", "•"),
                                                ("\uf04f", "Wingdings2", "✗"), ("y", "Wingdings-Regular", "•")])
def test_symbol_fonts_keep_ticks_and_crosses(text, font, expected):
    assert tool.symbol_text(text, font) == expected


def test_formula_numbers_near_the_page_edge_are_not_page_numbers():
    pages = []
    for n in range(1, 6):
        lines = [tool.Line(PLAIN, y0=300, y1=312), tool.Line(str(120 + n), y0=800, y1=812)]
        if n == 3:
            lines += [tool.Line("2", y0=775, y1=787), tool.Line("Chapter 9", y0=770, y1=782)]
        if n == 4:
            lines.append(tool.Line("Chapter 7", y0=20, y1=32))
        pages.append(page(n, *lines))
    tool.strip_furniture(pages, [])
    assert [p.printed for p in pages] == ["121", "122", "123", "124", "125"]
    assert [l.text for b in pages[2].blocks for l in b] == [PLAIN, "2", "Chapter 9"]


def test_columns_never_lose_or_repeat_a_line():
    middle = page(1).width / 2
    block = [tool.Line("79", x0=middle - 4, x1=middle + 4, y0=100, y1=110), tool.Line("left", x0=50, x1=90, y0=100, y1=110),
             tool.Line("a line across both columns", x0=50, x1=500, y0=115, y1=127)]
    checked = page(1)
    checked.blocks = [block]
    assert sorted(l.text for b in tool.order_blocks(checked) for l in b) == sorted(l.text for l in block)


def test_long_table_splits_between_rows_and_repeats_its_header():
    rows = [f"Element {n} | {n} | {n}" for n in range(1, 80)]
    out = [text for _, _, text in tool.chunk([(1, None, "explanation", "\n".join(["Name | Protons | Mass"] + rows))])]
    assert len(out) > 1 and all(t.startswith("Name | Protons | Mass\n") and len(t.split()) <= tool.MAX_WORDS for t in out)
    assert [r for t in out for r in t.split("\n")[1:]] == rows


def test_split_superscripts_are_joined():
    assert tool.clean("4 m s⁻ ²") == "4 m s⁻²" and tool.clean("x² y") == "x² y"


def test_long_paragraph_splits_at_sentences_and_line_hyphen_needs_evidence():
    pieces = tool.split_long(" ".join(["One two three four five six."] * 80))
    assert all(len(p.split()) <= 300 and p.endswith(".") for p in pieces) and len(pieces) == 2
    assert tool.join_lines(["uni-", "form pace"], {"uniform"}) == "uniform pace"
    assert tool.join_lines(["real-", "time clock"], {"time"}) == "real-time clock"


def test_stacked_fraction_is_flagged():
    stacked = page(1, tool.Line("v = ", y0=100, y1=112), tool.Line("s", y0=93, y1=105), tool.Line("t", y0=107, y1=119))
    plain = page(1, tool.Line("v = s ÷ t", y0=100, y1=112), tool.Line(PLAIN, y0=112, y1=124))
    assert tool.has_stacked_formula(stacked) and not tool.has_stacked_formula(plain)


@pytest.mark.parametrize("text,language,status", [
    ("lkbfdy lokj 20 lsdaM esa nwjh r; djrk gS", "hi", "unreadable"),  # legacy-font Hindi reads as Latin
    ("\ue001\ue002\ue003 speed of the rider is given here", "en", "unreadable"),
    ("साइक ə ल सवार ȟरʟ तय करता है", "hi", "unreadable"),  # wrong Unicode map
    ("ि साइकल सवार ा दूरी तय करता है", "hi", "unreadable"),  # detached vowel signs
    (PLAIN, "en", "ok"), (HINDI, "hi", "ok"),
])
def test_unreadable_text(text, language, status):
    checked = page(1, tool.Line(text), raw=text)
    tool.check_page(checked, language)
    assert checked.status == status
