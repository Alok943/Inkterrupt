"""Offline checks for tools/textbook/document_ai.py and normalize_blocks.py.

All text is synthetic and every HTTP reply is SIMULATED with httpx.MockTransport. Nothing here shows how
well Sarvam reads a page. Checks that need PyMuPDF run the CLI as test_textbook_extract.py does.
"""

import argparse
import json
import subprocess
import sys

import httpx
import pytest

from tests.test_textbook_extract import ENV, PYTHON, ROOT, body, cli, make, needs_pdf, run  # noqa: F401
from tools.textbook import document_ai as tool, extract as base, normalize_blocks as blocks

JOB = "20260101_synthetic"
RECORD = {"title": "Synthetic Science", "edition": "Synthetic demo", "level": "9", "subject": "Science",
          "chapter": "Motion", "language": "en", "synthetic": True}
SOURCE = b"synthetic source, not a real PDF"
WAITING = "While the bicycle is stationary, time passes and total distance stays constant."


def page_entry(number, printed=None, status="ok", flags=(), compared=False):
    return {"pdfPage": number, "printedPage": printed, "status": status, "flags": list(flags),
            "comparedWithPicture": compared}


def make_report(total=20, image_only=(7, 19), unreadable=(), blank=(), waiting=None, special=None):
    special = {7: page_entry(7, "93", "image_only", compared=True), **(special or {})}
    return {"source": {"sha256": base.hashlib.sha256(SOURCE).hexdigest()},
            "measured": {"pdfPages": total, "pagesNeedingReview": list(waiting or ()), "missingPages": {
                "image_only": list(image_only), "unreadable": list(unreadable), "blank": list(blank)}},
            "pages": [special.get(n, page_entry(n)) for n in range(1, total + 1)]}


@pytest.fixture(autouse=True)
def no_network(monkeypatch, tmp_path_factory):
    def refuse(*args, **options):
        raise AssertionError("a test tried to open a network connection")

    monkeypatch.setattr("socket.socket.connect", refuse)
    monkeypatch.setattr("socket.create_connection", refuse)
    monkeypatch.delenv("SARVAM_API_KEY", raising=False)
    home = tmp_path_factory.mktemp("home")  # the real key must never reach a test
    monkeypatch.setattr(tool.Path, "home", lambda: home)


@pytest.fixture
def chapter(tmp_path, monkeypatch):
    """A finished extraction folder. Copying PDF pages is replaced here and tested separately below."""
    monkeypatch.setattr(tool, "make_subset", lambda data, numbers: (f"pages {numbers}".encode(), 20))
    folder = tmp_path / "extraction"
    (folder / "pages").mkdir(parents=True)
    (tmp_path / "source.pdf").write_bytes(SOURCE)
    (folder / "report.json").write_text(json.dumps(make_report()), encoding="utf-8")
    local = [local_record(6, "The rider slows near the gate.", "4.1 The ride"),
             local_record(18, "Answer: 40 m", "Exercises", "solution")]
    (folder / "passages.jsonl").write_bytes(base.to_jsonl(local[:1]))
    (folder / "solutions.jsonl").write_bytes(base.to_jsonl(local[1:]))
    return tmp_path


def local_record(page, text, section=None, kind="explanation"):
    values = dict(RECORD, sourceId=f"local-{page}", section=section, pdfPage=page, printedPage=None, kind=kind, text=text)
    return {name: values[name] for name in base.FIELDS}


def planned(folder, **options):
    options.setdefault("max_pages", 2)
    summary, path = tool.plan(folder / "source.pdf", folder / "extraction", folder / "recovery", **options)
    assert summary["result"] == "planned", summary
    return tool.load_run(path)


def block(order, text, tag="paragraph", **more):
    return {"block_id": f"b{order}", "reading_order": order, "layout_tag": tag, "text": text,
            "coordinates": {"x1": 1, "y1": 2, "x2": 3, "y2": 4}, **more}


GOOD = {1: [block(1, "Waiting", "section-title"), block(2, WAITING)],
        2: [block(1, "4.9 Starting again", "section-title"), block(2, "The rider sets off after 20 s.")]}


def reply(pages=None, status="completed", **document):
    pages = GOOD if pages is None else pages
    entries = pages if isinstance(pages, list) else [
        {"page_num": n, "status": "completed", "image_width": 100, "image_height": 200, "blocks": b}
        for n, b in pages.items()]
    return {"job_id": JOB, "type": "digitise", "status": status, "usage": {"pages_total": len(entries)},
            "documents": [{"page_count": len(entries), "language": "en-IN", "status": status,
                           "partial": status != "completed", "pages": entries, **document}]}


class Server:
    """SIMULATED Parse API. `statuses` items are a state, an httpx.Response or an exception."""

    def __init__(self, statuses=("pending", "running", "completed"), post=None, results=None):
        self.statuses, self.post, self.results = list(statuses), post, results or [reply()]
        self.requests, self.time, self.pauses = [], 0.0, []
        self.http = httpx.Client(transport=httpx.MockTransport(self.answer))

    def answer(self, request):
        self.requests.append(request)
        if request.method == "POST":
            item = self.post or httpx.Response(201, json={"job_id": JOB, "status": "pending"})
        elif request.url.path.endswith("/status"):
            item = self.statuses.pop(0) if len(self.statuses) > 1 else self.statuses[0]
            if isinstance(item, str):
                item = httpx.Response(200, json={"job_id": JOB, "status": item, "pipeline": "digitise"})
        else:
            item = self.results.pop(0) if len(self.results) > 1 else self.results[0]
            if isinstance(item, dict):
                item = httpx.Response(200, json=item)
        if isinstance(item, Exception):
            raise item
        return item

    def sleep(self, seconds):
        self.pauses.append(seconds)
        self.time += seconds

    def count(self, method):
        return sum(r.method == method for r in self.requests)

    def submit(self, path, manifest, **options):
        return tool.submit(path, manifest, self.http, "Synthetic test data", 2, True, **options)

    def collect(self, path, wait=300):
        return tool.collect(path, self.http, wait, self.sleep, lambda: self.time)


def finished(folder, response=None, status="completed", **options):
    path, manifest = planned(folder, **options)
    server = Server([status], results=[response or reply(status=status)])
    server.submit(path, manifest)
    server.collect(path)
    tool.write_review(path, manifest, render=lambda data, count: [b"picture"] * count)
    return path, manifest


def decide(path, number, **changes):
    data = json.loads((path / "decisions.json").read_text(encoding="utf-8"))
    index = json.loads((path / "review" / "index.json").read_text(encoding="utf-8"))
    checks = next(list(p["checks"]) for p in index["pages"] if p["pdfPage"] == number)
    entry = next(d for d in data["decisions"] if d["pdfPage"] == number)
    entry.update({"source": "sarvam", "by": "Test reviewer", "checked": checks, **changes})
    (path / "decisions.json").write_text(json.dumps(data), encoding="utf-8")


def output(path, name):
    return [json.loads(line) for line in (path / "reviewed" / name).read_text(encoding="utf-8").splitlines()]


# --- Selection and the dry run -------------------------------------------------------------------

def test_selection_gives_sorted_unique_pages_with_reasons():
    report = make_report(image_only=[19, 7], unreadable=[3], blank=[4], waiting=[7, 3, 5, 6, 19], special={
        5: page_entry(5, flags=["possible_stacked_formula", "printed_page_unknown"]),
        6: page_entry(6, flags=["printed_page_unknown"])})
    selected, left_out = tool.select_pages(report, added={12: "table columns lost", 7: "check"}, excluded={19: "watermark"})
    assert list(selected) == [3, 5, 7, 12]
    assert selected[5] == ["flag:possible_stacked_formula"]  # page 6 only lacks a printed number
    assert selected[7] == ["image_only", "reviewer:check"]
    assert left_out == {19: "watermark"}


def test_pages_marked_blank_by_a_person_are_left_out():
    report = {**make_report(), "approval": {"pages": {"blank": [19]}}}
    assert list(tool.select_pages(report)[0]) == [7]
    with pytest.raises(tool.ToolError, match="blank"):
        tool.select_pages(report, added={19: "try anyway"})


@pytest.mark.parametrize("options", [{"added": {21: "x"}}, {"added": {0: "x"}}, {"excluded": {99: "x"}}, {"only": {5}}])
def test_selection_refuses_pages_it_cannot_support(options):
    with pytest.raises(tool.ToolError):
        tool.select_pages(make_report(), **options)


def test_reports_written_before_page_approval_still_work():
    report = make_report()
    for page in report["pages"]:
        del page["comparedWithPicture"]
    assert tool.verified_label(report, 7) is None
    report["review"] = {"reviewedPages": [7]}
    assert tool.verified_label(report, 7) == "93"


def test_dry_run_writes_a_manifest_without_http(chapter, monkeypatch, capsys):
    monkeypatch.setattr(httpx, "Client", lambda *a, **k: pytest.fail("the dry run made a client"))
    code = tool.main(["plan", "--source", str(chapter / "source.pdf"), "--extraction", str(chapter / "extraction"),
                      "--output", str(chapter / "recovery"), "--max-pages", "2"])
    summary = json.loads(capsys.readouterr().out)
    manifest = json.loads((tool.Path(summary["run"]) / "manifest.json").read_text(encoding="utf-8"))
    assert code == 0 and summary["dryRun"] and summary["networkRequests"] == 0
    assert [(p["page_num"], p["pdfPage"], p["printedPage"]) for p in manifest["pages"]] == [(1, 7, "93"), (2, 19, None)]
    assert manifest["language"] == "en-IN" and manifest["options"]["digital_text"] == "false"


@pytest.mark.parametrize("extra, code", [((), 2), (("--exclude", "7=x", "--exclude", "19=x"), 1)])
def test_budget_and_empty_selection_write_nothing(chapter, extra, code, capsys):
    assert tool.main(["plan", "--source", str(chapter / "source.pdf"), "--extraction", str(chapter / "extraction"),
                      "--output", str(chapter / "recovery"), *extra]) == code
    assert not (chapter / "recovery").exists()


def test_plan_refuses_unsafe_folders_and_other_books(chapter):
    source, extraction = chapter / "source.pdf", chapter / "extraction"
    with pytest.raises(tool.ToolError, match="inside the extraction"):
        tool.plan(source, extraction, extraction / "recovery")
    with pytest.raises(tool.ToolError, match="Git checkout"):
        tool.plan(source, extraction, ROOT / "recovery")
    source.write_bytes(b"another book")
    with pytest.raises(tool.ToolError, match="different PDF"):
        tool.plan(source, extraction, chapter / "recovery")


def test_run_id_depends_on_pages_and_a_changed_run_is_refused(chapter):
    path, manifest = planned(chapter)
    assert planned(chapter)[0] == path
    assert planned(chapter, only={7})[0] != path
    manifest["pages"][1]["pdfPage"] = 18
    tool.write(path / "manifest.json", manifest)
    with pytest.raises(tool.ToolError, match="changed after planning"):
        tool.load_run(path)


def test_a_chapter_without_passages_needs_its_details(chapter):
    for name in ("passages.jsonl", "solutions.jsonl"):
        (chapter / "extraction" / name).write_text("", encoding="utf-8")
    with pytest.raises(tool.ToolError, match="title"):
        planned(chapter)
    assert planned(chapter, details=RECORD)[1]["record"] == RECORD


# --- Submit once ---------------------------------------------------------------------------------

def test_submit_needs_approval_permission_budget_and_key(chapter, capsys):
    path, manifest = planned(chapter)
    never = lambda: pytest.fail("a client was made")  # noqa: E731
    assert tool.main(["submit", "--run", str(path)], client=never) == 2
    server = Server()
    with pytest.raises(tool.ToolError, match="permission"):
        tool.submit(path, manifest, server.http, " ", 2)
    with pytest.raises(tool.ToolError, match="max-pages"):
        tool.submit(path, manifest, server.http, "Synthetic", 1)
    assert tool.main(["submit", "--run", str(path), "--approve-upload", "--permission", "Synthetic"]) == 2
    assert "SARVAM_API_KEY" in capsys.readouterr().err
    assert server.requests == [] and not (path / "job.json").exists()


def test_the_key_comes_from_the_same_places_as_the_voice_app(monkeypatch):
    assert tool.api_key() == ""
    folder = tool.Path.home() / ".sarvam"
    folder.mkdir()
    (folder / "credentials").write_text("api_key = from-file\n", encoding="utf-8")
    assert tool.api_key() == "from-file"
    monkeypatch.setenv("SARVAM_API_KEY", "from-shell")
    assert tool.api_key() == "from-shell"


def test_pending_running_completed_uses_one_post_and_then_the_cache(chapter):
    path, manifest = planned(chapter)
    server = Server()
    server.submit(path, manifest)
    job = server.collect(path)
    assert (server.count("POST"), server.count("GET")) == (1, 4)
    assert job["state"] == "completed" and job["jobId"] == JOB and job["simulated"]
    sent = server.requests[0]
    assert sent.headers["Idempotency-Key"] == job["idempotencyKey"]
    form = sent.content.decode()
    assert "pages [7, 19]" in form and "en-IN" in form and "Synthetic Science" not in form
    before = (path / "job.json").read_bytes()
    assert tool.main(["resume", "--run", str(path)], client=lambda: pytest.fail("network")) == 0
    assert tool.main(["submit", "--run", str(path), "--approve-upload", "--permission", "x"],
                     client=lambda: pytest.fail("network")) == 0
    assert (path / "job.json").read_bytes() == before
    assert tool.plan(chapter / "source.pdf", chapter / "extraction", chapter / "recovery", 2)[0]["result"] == "existing_run_kept"


def test_resume_and_a_second_submit_reuse_the_saved_job(chapter):
    path, manifest = planned(chapter)
    first = Server(["running"])
    first.submit(path, manifest)
    with pytest.raises(tool.Pending, match="resume"):
        first.collect(path, wait=10)
    second = Server()
    with pytest.raises(tool.Pending, match="already has a job"):
        second.submit(path, manifest)
    assert tool.main(["submit", "--run", str(path), "--approve-upload", "--permission", "Synthetic"],
                     client=lambda: Server(["completed"]).http) == 0
    assert first.count("POST") == 1 and second.requests == []


@pytest.mark.parametrize("post", [
    httpx.ReadTimeout("slow"), httpx.WriteError("cut"), httpx.RemoteProtocolError("cut"),
    httpx.Response(500), httpx.Response(503), httpx.Response(302), httpx.Response(408),
    httpx.Response(409, json={"code": "IDEMPOTENCY_KEY_REUSED"}),
    httpx.Response(201, text="not json"), httpx.Response(201, json={"job_id": " "}), httpx.Response(201, json=[])])
def test_an_uncertain_upload_is_never_sent_again(chapter, post):
    path, manifest = planned(chapter)
    server = Server(post=post)
    for _ in range(3):
        with pytest.raises(tool.Pending, match="reconcile"):
            server.submit(path, manifest)
    with pytest.raises(tool.Pending, match="reconcile"):
        server.collect(path)
    assert len(server.requests) == 1
    assert tool.load_job(path)["state"] == "uncertain"


def test_a_crash_during_the_upload_blocks_another_one(chapter):
    path, manifest = planned(chapter)

    class Crash:
        def post(self, *args, **options):
            assert tool.load_job(path)["state"] == "submitting"  # saved before anything is sent
            raise KeyboardInterrupt

    with pytest.raises(KeyboardInterrupt):
        tool.submit(path, manifest, Crash(), "Synthetic", 2)
    server = Server()
    with pytest.raises(tool.Pending, match="reconcile"):
        server.submit(path, manifest)
    assert server.requests == []


def test_reconcile_by_job_id_or_by_confirming_that_no_job_exists(chapter):
    path, manifest = planned(chapter)
    lost = Server(post=httpx.ReadTimeout("slow"))
    with pytest.raises(tool.Pending):
        lost.submit(path, manifest)
    key = tool.load_job(path)["idempotencyKey"]
    with pytest.raises(tool.ToolError):
        tool.reconcile(path, Server().http, "another-job")
    assert tool.load_job(path)["state"] == "uncertain"
    tool.reconcile(path)
    again = Server()
    again.submit(path, manifest)
    assert again.requests[0].headers["Idempotency-Key"] == key  # Sarvam can still spot a duplicate
    with pytest.raises(tool.ToolError, match="needs no reconciling"):
        tool.reconcile(path)

    path, manifest = planned(chapter, only={7})
    with pytest.raises(tool.Pending):
        lost.submit(path, manifest)
    found = Server()
    assert tool.reconcile(path, found.http, JOB)["state"] == "submitted"
    assert found.count("POST") == 0


@pytest.mark.parametrize("status", [400, 401, 402, 403, 413, 429])
def test_a_refused_upload_stops_and_may_be_tried_again_by_hand(chapter, status):
    path, manifest = planned(chapter)
    refused = Server(post=httpx.Response(status, json={"code": "SOME_CODE", "detail": "private words"}))
    with pytest.raises(tool.ToolError, match="SOME_CODE") as error:
        refused.submit(path, manifest)
    assert "private words" not in str(error.value) + (path / "job.json").read_text(encoding="utf-8")
    assert len(refused.requests) == 1 and tool.load_job(path)["state"] == "not_submitted"
    assert Server().submit(path, manifest)["state"] == "submitted"


def test_no_connection_means_nothing_was_sent(chapter):
    path, manifest = planned(chapter)
    with pytest.raises(tool.Pending, match="nothing was sent"):
        Server(post=httpx.ConnectError("offline")).submit(path, manifest)
    assert tool.load_job(path)["state"] == "not_submitted"


# --- Polling -------------------------------------------------------------------------------------

def test_reads_are_retried_and_retry_after_is_respected(chapter):
    path, manifest = planned(chapter)
    server = Server([httpx.Response(429, headers={"Retry-After": "45"}), httpx.ReadTimeout("slow"), httpx.Response(502),
                     "completed"], results=[httpx.Response(409, json={"code": "RESULTS_NOT_READY"}), reply()])
    server.submit(path, manifest)
    assert server.collect(path)["state"] == "completed"
    assert server.pauses[0] >= 45 and server.count("POST") == 1


@pytest.mark.parametrize("statuses, wait", [
    ([httpx.Response(429, headers={"Retry-After": "900"})], 300), ([httpx.Response(503)], 3000),
    ([httpx.ConnectError("offline")], 3000), (["pending"], 40), (["something_new"], 300)])
def test_waiting_is_bounded_and_keeps_the_job(chapter, statuses, wait):
    path, manifest = planned(chapter)
    server = Server(statuses)
    server.submit(path, manifest)
    with pytest.raises(tool.Pending):
        server.collect(path, wait)
    assert server.time <= wait and server.count("POST") == 1
    assert tool.load_job(path)["state"] == "submitted"


@pytest.mark.parametrize("status", [401, 403, 404])
def test_reads_stop_on_errors_that_will_not_pass(chapter, status):
    path, manifest = planned(chapter)
    server = Server([httpx.Response(status)])
    server.submit(path, manifest)
    with pytest.raises(tool.ToolError, match=str(status)):
        server.collect(path)
    assert server.count("GET") == 1


def test_a_failed_job_keeps_its_code_and_the_local_text(chapter):
    path, manifest = planned(chapter)
    server = Server([httpx.Response(200, json={"job_id": JOB, "status": "failed", "error": {
        "code": "OCR_FAILED", "message": "private words"}})])
    server.submit(path, manifest)
    for _ in range(2):
        with pytest.raises(tool.ToolError, match="OCR_FAILED"):
            server.collect(path)
    assert server.count("GET") == 1 and not (path / "response.json").exists()


@pytest.mark.parametrize("changes", [{"job_id": "other"}, {"status": "running"}, {"type": "extract"}])
def test_a_reply_for_something_else_is_not_saved(chapter, changes):
    path, manifest = planned(chapter)
    server = Server(["completed"], results=[{**reply(), **changes}])
    server.submit(path, manifest)
    with pytest.raises(tool.ToolError, match="unexpected Parse result"):
        server.collect(path)
    assert not (path / "response.json").exists()


def test_a_changed_cached_result_is_refused(chapter):
    path, manifest = finished(chapter)
    (path / "response.json").write_text("{}", encoding="utf-8")
    with pytest.raises(tool.ToolError, match="changed after it was saved"):
        tool.build(path, manifest)


def test_retry_after_accepts_a_date():
    moment = tool.datetime(2026, 1, 1, tzinfo=tool.timezone.utc)
    response = httpx.Response(429, headers={"Retry-After": "Thu, 01 Jan 2026 00:01:00 GMT"})
    assert tool.retry_after(response, moment) == 60
    assert tool.retry_after(httpx.Response(429, headers={"Retry-After": "soon"})) is None


# --- Mapping and normalising ---------------------------------------------------------------------

def manifest_for(numbers=(7, 19), labels=("93", None), language="en"):
    return {"sourceSha256": "ab" * 32, "language": tool.LANGUAGES[language], "record": {**RECORD, "language": language},
            "pages": [{"page_num": i, "pdfPage": n, "printedPage": l} for i, (n, l) in enumerate(zip(numbers, labels), 1)]}


def one_page(*items, language="en", **page):
    entry = {"page_num": 1, "status": "completed", "blocks": list(items), **page}
    return blocks.normalize(reply([entry], language=tool.LANGUAGES[language]), manifest_for((7,), ("93",), language))[7]


def records_of(page, **options):
    return blocks.build_records(page, manifest_for((7,), ("93",)), **options)


def test_pages_returned_in_reverse_order_keep_their_original_numbers(chapter):
    path, manifest = finished(chapter, reply(dict(reversed(GOOD.items()))))
    decide(path, 7)
    decide(path, 19)
    tool.build(path, manifest)
    found = {r["pdfPage"]: r for r in output(path, "passages.jsonl")}
    assert found[7]["text"] == WAITING and found[7]["printedPage"] == "93"
    assert found[19]["text"] == "The rider sets off after 20 s." and found[19]["printedPage"] is None
    assert list(found[7]) == list(base.FIELDS)
    assert found[7]["sourceId"] == base.source_id(manifest["sourceSha256"], 7, WAITING, 1)
    origin = json.loads((path / "reviewed" / "provenance.json").read_text(encoding="utf-8"))[found[19]["sourceId"]]
    assert (origin["page_num"], origin["jobId"], origin["simulated"]) == (2, JOB, True)
    assert [b["order"] for b in origin["blocks"]] == [2]


def test_blocks_are_sorted_by_reading_order():
    page = one_page(block(3, "Third."), block(1, "Heading here", "section-title"), block(2, "Second."))
    assert [b["order"] for b in page["blocks"]] == [1, 2, 3] and page["problems"] == []


@pytest.mark.parametrize("response, problem", [
    (reply([*reply()["documents"][0]["pages"], {"page_num": 1, "blocks": GOOD[1]}]), "duplicate_page"),
    (reply({1: GOOD[1]}), "missing_page"),
    (reply({**GOOD, 3: GOOD[1]}), "unexpected_page"),
    (reply([{"page_num": True, "blocks": GOOD[1]}, {"page_num": 2, "blocks": GOOD[2]}]), "unexpected_page"),
    (reply(page_count=5), "unexpected_page_count"),
    (reply(language="hi-IN"), "unexpected_language"),
    ({**reply(), "documents": reply()["documents"] * 2}, "expected_one_document"),
    ({**reply(), "documents": []}, "expected_one_document"),
    ({}, "expected_one_document"),
])
def test_a_doubtful_set_of_pages_holds_the_whole_batch(response, problem):
    pages = blocks.normalize(response, manifest_for())
    assert set(pages) == {7, 19} and all(problem in p["problems"] for p in pages.values())


@pytest.mark.parametrize("page, problem", [
    ({"blocks": [block(1, "One."), block(1, "Two.")]}, "reading_order_ambiguous"),
    ({"blocks": [block(1, "One."), {**block(2, "Two."), "reading_order": None}]}, "reading_order_missing"),
    ({"blocks": [{**block(1, "One."), "reading_order": "1"}]}, "reading_order_missing"),
    ({"blocks": []}, "no_blocks"), ({"blocks": None}, "no_blocks"),
    ({"blocks": [block(1, "One.")], "status": "failed"}, "page_not_completed"),
    ({"blocks": [block(1, None)]}, "block_text_missing"),
    ({"blocks": [block(1, "One.", "mystery-tag")]}, "unknown_layout_tag"),
    ({"blocks": [block(1, "A drawing of a bicycle.", "diagram")]}, "no_text"),
    ({"blocks": [block(1, "<table><tr><td>1</td></tr>", "table")]}, "table_unreadable"),
])
def test_a_doubtful_page_is_held(page, problem):
    source = {"page_num": 1, "status": "completed", **page}
    assert problem in blocks.normalize(reply([source]), manifest_for((7,), ("93",)))[7]["problems"]


def test_a_gap_in_the_order_must_be_checked():
    page = one_page(block(1, "One."), block(3, "Three."))
    assert page["problems"] == [] and "reading_order_gap" in page["checks"]


def test_descriptions_of_pictures_and_page_furniture_never_become_book_text():
    page = one_page(block(1, "Motion 93", "header"), block(2, "Waiting", "section-title"), block(3, WAITING),
                    block(4, "The image shows a red bicycle.", "image"), block(5, "Fig. 4.2 The ride", "image-caption"),
                    block(6, "93", "Page_Number"))
    text = " ".join(r["text"] for r in records_of(page)[0])
    assert "red bicycle" not in text and "93" not in text and "Fig. 4.2" in text
    assert "figure" in page["checks"] and page["excluded"] == [1, 4, 6]


def test_table_keeps_headers_signs_units_and_powers():
    page = one_page(block(1, "Readings", "section-title"), block(2, (
        "<table><caption>Table 4.1</caption><thead><tr><th>Time (s)</th><th colspan='2'>Speed (m s<sup>-1</sup>)</th></tr>"
        "</thead><tbody><tr><td rowspan=2>10</td><td>−2</td><td>&lt; 3</td></tr><tr><td>4</td><td>v<sub>2</sub></td></tr>"
        "</tbody></table>"), "table"))
    records, _, _ = records_of(page)
    assert records[0]["text"] == ("Table 4.1\n\nTime (s) | Speed (m s⁻¹) | Speed (m s⁻¹)\n10 | −2 | < 3\n10 | 4 | v₂")
    assert {"table", "formula"} <= set(page["checks"]) and "characters" not in page["checks"]


@pytest.mark.parametrize("html", [
    "<table></table>", "plain words", "<table>lost words<tr><td>1</td></tr><tr><td>2</td></tr></table>",
    "<table><tr><td>1<table><tr><td>2</td></tr></table></td></tr><tr><td>3</td></tr></table>",
    "<table><tr><td colspan=999>1</td></tr><tr><td>2</td></tr></table>"])
def test_a_table_that_needs_guessing_is_refused(html):
    assert blocks.read_table(html) is None


def test_uneven_rows_need_a_check_and_scripts_are_dropped():
    html = "<table><tr><th>A</th><th>B</th></tr><tr><td>1<script>alert(1)</script></td></tr></table>"
    page = one_page(block(1, "Readings", "section-title"), block(2, html, "table"))
    assert "table_columns_uneven" in page["checks"]
    assert records_of(page)[0][0]["text"] == "A | B\n1"


def test_shapes_seen_in_the_live_pilot():
    page = one_page(
        block(1, "4.4 A ride with a wait", "section-title"),
        block(2, "The table shows a ride of 20 s followed by a wait\nof 10 s.\nTime (s) Total distance (m)\n0 0\n10 20\nRead it."),
        block(3, "Example 4.2", "section-title"),
        block(4, "Find the speed.\n\nSolution:\n\nSpeed = 40 m ÷ 20 s = 2 m s^-1."))
    assert page["blocks"][1]["parts"] == ["The table shows a ride of 20 s followed by a wait of 10 s.",
                                          "Time (s) Total distance (m)", "0 0", "10 20", "Read it."]
    assert "table" in page["checks"] and page["blocks"][3]["text"].endswith("s^-1.")  # the original stays
    assert records_of(page)[0][-1]["text"] == "Solution:\n\nSpeed = 40 m ÷ 20 s = 2 m s⁻¹."


@pytest.mark.parametrize("text, expected", [("10^{-19} C", "10⁻¹⁹ C"), ("x^2 + 1", "x² + 1"), ("x^2.5", "x^2.5"),
                                            ("x^12/3", "x^12/3"), ("x^n", "x^n"), ("m s^-1.", "m s⁻¹.")])
def test_only_clear_powers_are_converted(text, expected):
    assert blocks.powers(text) == expected


def test_signed_links_are_not_saved(chapter):
    path, _ = finished(chapter, reply(source_file={"url": "https://example.invalid/?X-Amz-Signature=x"}))
    assert "Signature" not in (path / "response.json").read_text(encoding="utf-8")


def test_an_unedited_decision_file_follows_a_new_candidate(chapter):
    path, manifest = finished(chapter)
    data = json.loads((path / "decisions.json").read_text(encoding="utf-8"))
    data["decisions"][0]["candidateSha256"] = "old"
    for name in ("decisions.json", "review/decisions.template.json"):
        tool.write(path / name, data)
    tool.write_review(path, manifest, render=lambda data, count: [b"picture"] * count)
    assert '"old"' not in (path / "decisions.json").read_text(encoding="utf-8")


def test_worked_answers_are_separated():
    page = one_page(block(1, "Example 4.1", "section-title"), block(2, "Find the speed for 40 m in 20 s.\nSolution\n40 m ÷ 20 s"),
                    block(3, "= 2 m s⁻¹", "formula"), block(4, "4.2 Waiting", "section-title"), block(5, WAITING),
                    block(6, "Exercises", "section-title"), block(7, "1. How far? Answer: 40 m", "ordered-list"))
    records, _, held = records_of(page)
    solutions = [r["text"] for r in records if r["kind"] == "solution"]
    assert solutions == ["Solution\n\n40 m ÷ 20 s\n\n= 2 m s⁻¹", "Answer: 40 m"] and held == []
    assert [r["kind"] for r in records] == ["example", "solution", "explanation", "exercise", "solution"]
    assert not any("÷" in r["text"] or "40 m" == r["text"][-4:] for r in records if r["kind"] != "solution")
    assert "boundaries" in page["checks"]


def test_an_answer_word_without_a_clear_label_asks_for_a_check():
    page = one_page(block(1, "4.2 Waiting", "section-title"), block(2, "How far? Solution 40 m in all."))
    assert "boundaries" in page["checks"]
    assert "boundaries" not in one_page(*GOOD[1])["checks"]


def test_a_reviewer_can_mark_an_answer_that_has_no_label():
    page = one_page(block(1, "Pause and Ponder", "section-title"), block(2, "Why is the line flat?"),
                    block(3, "Because the distance stays the same."))
    assert [r["kind"] for r in records_of(page)[0]] == ["exercise"]
    records, _, _ = records_of(page, starts={3: "solution"})
    assert [r["kind"] for r in records] == ["exercise", "solution"]


def test_text_before_the_first_heading_is_quarantined_until_a_person_decides():
    page = one_page(block(1, "so the speed is 2 m s⁻¹."), block(2, "4.2 Waiting", "section-title"), block(3, WAITING))
    records, _, held = records_of(page)
    assert [r["text"] for r in records] == [WAITING]
    assert held == [{"pdfPage": 7, "block": 1, "reason": "opening_context_unknown", "text": "so the speed is 2 m s⁻¹."}]
    records, _, held = records_of(page, opening={"kind": "solution", "section": "Example 4.1"})
    assert [(r["kind"], r["section"]) for r in records] == [("solution", "Example 4.1"), ("explanation", "4.2 Waiting")]
    assert held == []


def test_long_text_is_split_and_each_piece_keeps_its_block():
    long = " ".join(f"Sentence {n} has five words." for n in range(160))
    page = one_page(block(1, "Long", "section-title"), block(2, long), block(3, "The end."))
    records, used, _ = records_of(page)
    assert len(records) > 2 and all(len(r["text"].split()) <= base.MAX_WORDS for r in records)
    assert used[records[0]["sourceId"]] == [2] and 3 in used[records[-1]["sourceId"]]


def test_hindi_pages_use_their_own_language():
    text = "साइकिल सवार 20 सेकंड में 40 मीटर दूरी तय करता है।"
    page = one_page(block(1, "उदाहरण 4.1", "section-title"), block(2, text), block(3, "हल: चाल 2 m s⁻¹ है।"), language="hi")
    records, _, _ = blocks.build_records(page, manifest_for((7,), ("93",), "hi"))
    assert [r["kind"] for r in records] == ["example", "solution"] and records[0]["language"] == "hi"
    wrong = one_page(block(1, "This page is English."), language="hi")
    assert "characters_unreadable" in wrong["problems"]


# --- Review and decisions ------------------------------------------------------------------------

def test_an_unresolved_page_cannot_enter_student_passages(chapter):
    path, manifest = finished(chapter)
    report = tool.build(path, manifest)
    assert output(path, "passages.jsonl") == output(path, "solutions.jsonl") == []
    assert [q["pdfPage"] for q in output(path, "quarantine.jsonl")] == [7, 19]
    decide(path, 7)
    report = tool.build(path, manifest)
    assert {r["pdfPage"] for r in output(path, "passages.jsonl")} == {7}
    assert report["decisions"] == {7: "sarvam", 19: "unresolved"} and report["published"] is False
    data = json.loads((path / "decisions.json").read_text(encoding="utf-8"))
    data["decisions"] = []
    tool.write(path / "decisions.json", data)
    tool.build(path, manifest)
    assert output(path, "passages.jsonl") == []


def test_a_partial_job_can_be_inspected_but_not_used(chapter):
    path, manifest = finished(chapter, status="partially_completed")
    assert "batch_partially_completed" in (path / "review" / "page-0007" / "compare.txt").read_text(encoding="utf-8")
    decide(path, 7)
    with pytest.raises(tool.ToolError, match="held"):
        tool.build(path, manifest)


@pytest.mark.parametrize("changes, message", [
    ({"by": " "}, "name the person"), ({"checked": []}, "checked"), ({"candidateSha256": "0"}, "changed after"),
    ({"localSha256": "0"}, "changed after"), ({"printedPage": "94"}, "verified label"), ({"printedPage": 93}, "as text"),
    ({"opening": {"kind": "story"}}, "opening"), ({"starts": [{"block": 9, "kind": "solution"}]}, "start"),
    ({"source": "local"}, "no local text"), ({"source": "yes"}, "source")])
def test_a_doubtful_decision_stops_the_build(chapter, changes, message):
    path, manifest = finished(chapter)
    decide(path, 7, **changes)
    with pytest.raises(tool.ToolError, match=message):
        tool.build(path, manifest)
    assert not (path / "reviewed").exists()


def test_a_reviewer_can_keep_the_local_page_and_add_a_label(chapter):
    kept = local_record(12, "The local text is already good.")
    with (chapter / "extraction" / "passages.jsonl").open("ab") as stream:
        stream.write(base.to_jsonl([kept]))
    page = {1: GOOD[1], 2: GOOD[2]}
    path, manifest = finished(chapter, reply(page), added={12: "possible lost column"}, only={12, 19})
    decide(path, 12, source="local", checked=[])
    decide(path, 19, printedPage="105")
    tool.build(path, manifest)
    first, second = output(path, "passages.jsonl")
    assert first == kept and second["printedPage"] == "105"


def test_review_compares_both_texts_and_keeps_existing_decisions(chapter):
    path, manifest = finished(chapter)
    compare = (path / "review" / "page-0007" / "compare.txt").read_text(encoding="utf-8")
    assert "SIMULATED" in compare and "(nothing extracted)" in compare and "[2 paragraph] While the bicycle" in compare
    index = json.loads((path / "review" / "index.json").read_text(encoding="utf-8"))["pages"]
    assert index[0]["previousPage"] == {"known": True, "kind": "explanation", "section": "4.1 The ride"}
    assert index[1]["previousPage"]["kind"] == "solution"
    decide(path, 7, reason="mine")
    before = (path / "decisions.json").read_bytes()
    tool.write_review(path, manifest, render=lambda data, count: [b"picture"] * count)
    assert (path / "decisions.json").read_bytes() == before


def test_differences_show_lost_signs_units_and_powers():
    lost, gained = tool.token_differences("The change is -5 m s⁻¹ or 20 cm", "The change is 5 m s or 20 m")
    assert "-5" in lost and "⁻¹" in lost and "cm" in lost and "5" in gained


def test_the_same_input_gives_the_same_output_and_leaves_the_extraction_alone(chapter):
    before = {p: p.read_bytes() for p in (chapter / "extraction").rglob("*") if p.is_file()}
    path, manifest = finished(chapter)
    decide(path, 7)
    tool.build(path, manifest)
    first = {p.name: p.read_bytes() for p in (path / "reviewed").iterdir()}
    tool.build(path, manifest)
    assert {p.name: p.read_bytes() for p in (path / "reviewed").iterdir()} == first
    assert {p: p.read_bytes() for p in (chapter / "extraction").rglob("*") if p.is_file()} == before


def test_a_page_that_ends_in_an_answer_warns_about_the_next_one(chapter):
    path, manifest = finished(chapter, reply({1: [block(1, "Example 4.1"), block(2, "How far?"), block(3, "Solution: 40 m")],
                                              2: GOOD[2]}))
    decide(path, 7)
    assert "page 8" in tool.build(path, manifest)["warnings"][0]


def test_page_arguments():
    assert tool.page_reason("12=table columns lost") == (12, "table columns lost")
    assert tool.page_list("7,19") == {7, 19}
    for function, value in ((tool.page_reason, "12"), (tool.page_reason, "12= "), (tool.page_list, "x")):
        with pytest.raises(argparse.ArgumentTypeError):
            function(value)


# --- With real PDFs ------------------------------------------------------------------------------

OFFLINE = """import runpy, socket, sys
def refuse(*a, **k): raise SystemExit("network used")
socket.socket.connect = socket.create_connection = refuse
sys.argv = sys.argv[1:]
sys.path.insert(0, sys.argv[0].rsplit("/", 1)[0])
runpy.run_path(sys.argv[0], run_name="__main__")
"""


def offline(script, *args):
    return subprocess.run([PYTHON, "-c", OFFLINE, f"tools/textbook/{script}", *map(str, args)], capture_output=True,
                          text=True, encoding="utf-8", env=ENV, cwd=ROOT)


@needs_pdf
def test_real_dry_run_maps_pages_7_and_19(make, tmp_path):  # noqa: F811
    words = "The rider keeps a steady pace and the clock advances during the ride."
    spec = [{"image": True} if n in (7, 19) else body(words) for n in range(1, 21)]
    result = make(spec)
    assert result.measured["missingPages"]["image_only"] == [7, 19]
    process = offline("document_ai.py", "plan", "--source", tmp_path / "source.pdf", "--extraction", tmp_path / "out",
                      "--output", tmp_path / "recovery", "--max-pages", 2)
    assert process.returncode == 0, process.stderr
    path, manifest = tool.load_run(tool.Path(json.loads(process.stdout)["run"]))
    assert [(p["page_num"], p["pdfPage"], p["printedPage"]) for p in manifest["pages"]] == [(1, 7, None), (2, 19, None)]
    assert (path / "subset.pdf").read_bytes().startswith(b"%PDF")


@needs_pdf
def test_page_copy_holds_no_metadata_links_or_attachments(tmp_path):
    script = """import sys; sys.path.insert(0, "tools/textbook")
import pymupdf, document_ai
doc = pymupdf.open()
for n in range(3):
    page = doc.new_page(); page.insert_text((72, 90), f"PAGE{n + 1}")
    page.insert_link({"kind": pymupdf.LINK_URI, "from": pymupdf.Rect(0, 0, 50, 50), "uri": "https://example.invalid"})
    page.add_file_annot((90, 90), b"SECRET", "secret.txt")
doc.set_metadata({"author": "SECRET", "title": "SECRET"}); doc.set_xml_metadata("<x>SECRET</x>")
doc.embfile_add("secret", b"SECRET")
first, total = document_ai.make_subset(doc.tobytes(), [1, 3])
assert total == 3 and first == document_ai.make_subset(doc.tobytes(), [1, 3])[0], "not repeatable"
out = pymupdf.open(stream=first)
assert [p.get_text().strip() for p in out] == ["PAGE1", "PAGE3"]
assert not out.embfile_count() and not out.metadata["author"] and not out.get_xml_metadata()
assert not any(p.get_links() or list(p.annots()) for p in out) and b"SECRET" not in out.tobytes(expand=255)
"""
    process = subprocess.run([PYTHON, "-c", script], capture_output=True, text=True, encoding="utf-8", env=ENV, cwd=ROOT)
    assert process.returncode == 0, process.stderr


@needs_pdf
def test_the_offline_demo(tmp_path):
    process = offline("document_ai_demo.py", tmp_path / "demo")
    assert process.returncode == 0, process.stdout + process.stderr
    assert "SIMULATED Parse, submitted twice: 1 upload" in process.stdout
    path = next((tmp_path / "demo" / "recovery" / "document-ai").iterdir())
    solutions = output(path, "solutions.jsonl")
    assert len(solutions) == 1 and "2 m s⁻¹" in solutions[0]["text"]
    assert not any("÷" in r["text"] for r in output(path, "passages.jsonl"))
    assert all(r["synthetic"] for r in solutions)
