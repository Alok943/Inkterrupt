"""Run the whole recovery offline with an original synthetic chapter and a SIMULATED Parse reply.

    python tools/textbook/document_ai_demo.py "C:\\path\\outside\\git\\document-ai-demo"

Page 2 of the chapter is a picture, so extract.py finds no text there. The reply below was written by
hand from the same page. It shows the steps, not how well Sarvam reads a page. No key is needed.
"""

import argparse
import contextlib
import io
import json
import sys
from pathlib import Path

import httpx
import make_fixture
import pymupdf

import document_ai
import extract

SCAN = 2
JOB_ID = "simulated-job-0001"
ROWS = [["Time (s)", "Total distance (m)"], ["0", "0"], ["10", "20"], ["20", "40"], ["30", "40"]]
QUESTION = "A cyclist rides 40 m in 20 s and then waits for 10 s. Find the speed during the ride."
ANSWER = "Speed = 40 m ÷ 20 s = 2 m s⁻¹."
SPEC = [
    {"footer": "61", "items": [
        ["heading", "4.3 Reading a ride table"],
        ["body", "A table can record the total distance at equal times. Read each row from left to right and "
                 "compare it with the row above."]]},
    {"footer": "62", "items": [
        ["heading", "4.4 A ride with a wait"],
        ["body", "The table shows a ride of 20 s followed by a wait of 10 s."],
        *[["body", "        ".join(row)] for row in ROWS],
        ["bold", "Example 4.2"], ["body", QUESTION], ["bold", "Solution:"], ["body", ANSWER]]},
    {"footer": "63", "items": [
        ["heading", "4.5 After the wait"],
        ["body", "When the rider starts again, the total distance begins to grow from the value it had during "
                 "the wait."]]},
]
BLOCKS = [
    ("section-title", "4.4 A ride with a wait"),
    ("paragraph", "The table shows a ride of 20 s followed by a wait of 10 s."),
    ("table", "<table>" + "".join(
        "<tr>" + "".join(f"<{tag}>{cell}</{tag}>" for cell in row) + "</tr>"
        for tag, row in zip(["th", "td", "td", "td", "td"], ROWS)) + "</table>"),
    ("section-title", "Example 4.2"), ("paragraph", QUESTION),
    ("paragraph", "Solution:"), ("paragraph", ANSWER), ("page-number", "62"),
]


def make_chapter(path):
    """Write the chapter with one page replaced by a picture of itself."""
    with make_fixture.build(SPEC) as doc:
        picture = doc[SCAN - 1].get_pixmap(dpi=150).tobytes("png")
        area = doc[SCAN - 1].rect
        doc.delete_page(SCAN - 1)
        doc.new_page(SCAN - 1, width=area.width, height=area.height).insert_image(area, stream=picture)
        doc.save(path, no_new_id=True)


def simulated_client(log):
    """Answers from this file. MockTransport never opens a connection."""
    states = iter(["pending", "running", "completed"])
    blocks = [{"block_id": f"p1-b{n}", "text": text, "layout_tag": tag, "reading_order": n,
               "coordinates": {"x1": 150, "y1": 150 * n, "x2": 1090, "y2": 150 * n + 90}}
              for n, (tag, text) in enumerate(BLOCKS, 1)]
    usage = {"pages_total": 1, "pages_processed": 1, "pages_succeeded": 1, "pages_failed": 0}

    def answer(request):
        log.append(request.method)
        if request.method == "POST":
            return httpx.Response(201, json={"job_id": JOB_ID, "status": "pending", "run_id": "simulated"})
        if request.url.path.endswith("/status"):
            return httpx.Response(200, json={"job_id": JOB_ID, "status": next(states), "pipeline": "digitise"})
        return httpx.Response(200, json={
            "job_id": JOB_ID, "type": "digitise", "status": "completed", "usage": usage,
            "documents": [{"page_count": 1, "language": "en-IN", "status": "completed", "partial": False,
                           "pages": [{"page_num": 1, "status": "completed", "image_width": 1240,
                                      "image_height": 1754, "blocks": blocks[::-1]}]}]})

    return httpx.Client(transport=httpx.MockTransport(answer))


def quietly(function, *args, **options):
    captured = io.TextIOWrapper(io.BytesIO(), encoding="utf-8")
    with contextlib.redirect_stdout(captured):
        code = function(*args, **options)
    captured.seek(0)
    text = captured.read()
    if code:
        raise SystemExit(f"The demo stopped with exit code {code}.\n{text}")
    return text


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("output", type=Path, help="a new or empty folder outside Git")
    folder = parser.parse_args().output
    sys.stdout.reconfigure(encoding="utf-8")
    pymupdf.TOOLS.mupdf_display_errors(False)
    try:
        folder = extract.outside_git(folder, "output")
    except extract.ExtractError as error:
        raise SystemExit(f"error: {error}") from error
    if folder.exists() and any(folder.iterdir()):
        raise SystemExit(f"{folder} is not empty. Choose a new folder.")
    folder.mkdir(parents=True, exist_ok=True)
    source, local, requests = folder / "chapter.pdf", folder / "extraction", []
    make_chapter(source)
    quietly(extract.main, ["--source", str(source), "--output", str(local), "--title", "Synthetic Science",
                           "--edition", "Synthetic demo", "--level", "9", "--subject", "Science", "--chapter",
                           "Motion", "--language", "en", "--synthetic"])
    dry_run = json.loads(quietly(document_ai.main, [
        "plan", "--source", str(source), "--extraction", str(local), "--output", str(folder / "recovery")]))
    run = Path(dry_run["run"])
    print("1. Dry run:", json.dumps(dry_run["selected"]))
    for _ in range(2):  # the second call finds the saved result
        quietly(document_ai.main, ["submit", "--run", str(run), "--approve-upload", "--permission",
                                   "Synthetic page, no permission needed"],
                client=lambda: simulated_client(requests), simulated=True)
    print(f"2. SIMULATED Parse, submitted twice: {requests.count('POST')} upload, {requests.count('GET')} reads")
    quietly(document_ai.main, ["review", "--run", str(run)])
    quietly(document_ai.main, ["build", "--run", str(run)])
    before = json.loads((run / "reviewed" / "report.json").read_text(encoding="utf-8"))
    print(f"3. Before a decision: {before['passages']} passages, {before['quarantined']} page in quarantine")
    decisions = json.loads((run / "decisions.json").read_text(encoding="utf-8"))
    page = json.loads((run / "review" / "index.json").read_text(encoding="utf-8"))["pages"][0]
    decisions["decisions"][0].update(source="sarvam", by="Demo script, not a person", printedPage="62",
                                     reason="Sample only. A person compares original.png first", checked=list(page["checks"]))
    document_ai.write(run / "decisions.json", decisions)
    quietly(document_ai.main, ["build", "--run", str(run)])
    after = json.loads((run / "reviewed" / "report.json").read_text(encoding="utf-8"))
    print(f"4. After a sample decision: {after['passages']} passages, {after['solutions']} worked answer kept apart")
    print("5. Sample decision:", json.dumps(decisions["decisions"][0], indent=2))
    print(f"Compare: {run / 'review' / 'page-0002'}\nResult:  {run / 'reviewed'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
