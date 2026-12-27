"""Recover pages that extract.py missed, using Sarvam Parse, for a person to review.

    plan       list the pages, check the budget, write a manifest. Makes no network calls
    submit     upload the selected pages once. Needs --approve-upload and --permission. Costs credits
    resume     collect the result of a saved job. Never uploads
    reconcile  settle an upload whose outcome is unknown, after a person has checked the dashboard
    review     write comparison files and an unresolved decision file. Offline
    build      apply the reviewer's decisions inside the run folder. Offline. Publishes nothing

Every file is written outside Git. See README.md in this folder.
"""

import argparse
import contextlib
import difflib
import email.utils
import json
import os
import random
import re
import sys
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

try:
    from tools.textbook import extract as base, normalize_blocks as blocks
except ImportError:  # run as a script from this folder
    import extract as base
    import normalize_blocks as blocks

API = "https://api.sarvam.ai/doc-ai/v1/job"
LANGUAGES = {"en": "en-IN", "hi": "hi-IN"}
OPTIONS = {"output_format": "json", "content_type": "printed", "digital_text": "false"}
API_PAGE_LIMIT = 20  # pages in one Parse request
RECORD = ("title", "edition", "level", "subject", "chapter", "language", "synthetic")
CHOICES = ("sarvam", "local", "unresolved")
REQUEST_SECONDS = 60
MAX_GET_FAILURES = 6

ToolError = base.ExtractError


class Pending(Exception):
    """Nothing is wrong with the input, but a person or more time is needed. Exit code 3."""


# --- Files -------------------------------------------------------------------------------------

def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def write(path, content):
    """Replace a file in one step, and flush it, so a crash cannot leave a half-written state."""
    if not isinstance(content, bytes):
        content = (content if isinstance(content, str) else
                   json.dumps(content, ensure_ascii=False, indent=2) + "\n").encode("utf-8", "backslashreplace")
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".tmp")
    with temporary.open("wb") as stream:
        stream.write(content)
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(temporary, path)


def read_json(path, name):
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError as error:
        raise ToolError(f"No {name} at {path}.") from error
    except ValueError as error:
        raise ToolError(f"The {name} at {path} is not valid JSON.") from error
    if not isinstance(value, dict):
        raise ToolError(f"The {name} at {path} must be a JSON object.")
    return value


def sha256(data):
    return base.hashlib.sha256(data).hexdigest()


def read_records(folder):
    records = []
    for name in ("passages.jsonl", "solutions.jsonl"):
        path = folder / name
        if path.is_file():
            records += [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    return records


# --- Plan --------------------------------------------------------------------------------------

def select_pages(report, added=None, excluded=None, only=None):
    """Return ({pdfPage: [reasons]}, {pdfPage: why it was left out}). Sorted, without duplicates."""
    added, excluded = added or {}, excluded or {}
    try:
        known = {page["pdfPage"]: page for page in report["pages"]}
        measured = report["measured"]
        missing, waiting = measured["missingPages"], measured["pagesNeedingReview"]
        total = measured["pdfPages"]
        marked_blank = set(report.get("approval", {}).get("pages", {}).get("blank", ()))
        blank = set(missing.get("blank", ())) | marked_blank
        reasons, left_out = {}, {}
        for status in ("image_only", "unreadable"):
            for number in missing.get(status, ()):
                reasons.setdefault(number, []).append(status)
        for number in waiting:
            if number not in reasons:
                flags = sorted(set(known[number]["flags"]) - base.REVIEW_FREE)
                if flags:  # an unknown printed number alone is never a reason
                    reasons[number] = [f"flag:{flag}" for flag in flags]
    except (KeyError, TypeError, AttributeError) as error:
        raise ToolError(f"report.json is not a report from extract.py: {error!r}") from error
    for number, reason in added.items():
        reasons.setdefault(number, []).append(f"reviewer:{reason}")
    for number in {*reasons, *excluded, *(only or ())}:
        if type(number) is not int or not 1 <= number <= total or number not in known:
            raise ToolError(f"Page {number} is not a page of this extraction.")
    if wrong := sorted(set(added) & (blank | set(excluded))):
        raise ToolError(f"Pages {wrong} are blank or excluded, so they cannot also be added.")
    if only is not None and (unknown := sorted(set(only) - set(reasons))):
        raise ToolError(f"--only lists pages that are not selected: {unknown}. Use --add with a reason.")
    for number in sorted(reasons):
        if number in excluded:
            left_out[number] = excluded[number]
        elif number in blank:
            left_out[number] = "blank page"
        elif only is not None and number not in only:
            left_out[number] = "not in --only"
    return {n: reasons[n] for n in sorted(reasons) if n not in left_out}, left_out


def verified_label(report, number):
    """A printed number counts only after the page was compared with its picture."""
    page = next(p for p in report["pages"] if p["pdfPage"] == number)
    compared = page.get("comparedWithPicture") or number in report.get("review", {}).get("reviewedPages", ())
    return page["printedPage"] if compared else None


def cache_key(manifest):
    return blocks.digest([manifest["sourceSha256"], [p["pdfPage"] for p in manifest["pages"]],
                          manifest["language"], manifest["options"]])


def make_subset(data, numbers):
    """Copy only the chosen pages, without metadata, links, notes or attachments. Returns (pdf, page count)."""
    try:
        import pymupdf
    except ImportError as error:
        raise ToolError("PyMuPDF is not available in this Python. See tools/textbook/README.md.") from error
    try:
        with pymupdf.open(stream=data, filetype="pdf") as source, pymupdf.open() as subset:
            if source.needs_pass:
                raise ToolError("The PDF is password protected.")
            total = source.page_count
            if max(numbers) > total:
                raise ToolError(f"The PDF has only {total} pages.")
            for number in numbers:
                subset.insert_pdf(source, from_page=number - 1, to_page=number - 1, links=False, annots=False,
                                  widgets=False)
            for xref in range(1, subset.xref_length()):
                if subset.xref_object(xref, compressed=True).startswith("<<"):
                    for key in ("Metadata", "PieceInfo", "AA", "Thumb", "AF"):
                        if subset.xref_get_key(xref, key)[0] != "null":
                            subset.xref_set_key(xref, key, "null")
            subset.set_metadata({})
            subset.del_xml_metadata()
            result = subset.tobytes(garbage=4, deflate=True, no_new_id=True)
        with pymupdf.open(stream=result, filetype="pdf") as check:
            objects = " ".join(check.xref_object(xref, compressed=True) for xref in range(1, check.xref_length()))
            unwanted = [name for name in ("/EmbeddedFile", "/Filespec", "/JavaScript", "/Launch", "/Annots",
                                          "/OpenAction", "/Metadata") if re.search(name + r"\b", objects)]
            if check.page_count != len(numbers) or check.embfile_count() or unwanted or any(
                    value for key, value in check.metadata.items() if key not in ("format", "encryption")):
                raise ToolError(f"The page copy still holds unexpected content: {unwanted or 'metadata'}.")
    except ToolError:
        raise
    except Exception as error:
        raise ToolError(f"The selected pages could not be copied: {error}") from error
    return result, total


def plan(source, extraction, output, max_pages=1, added=None, excluded=None, only=None, details=None):
    """Write a manifest for the selected pages. Returns (summary, run folder or None)."""
    source = base.outside_git(source, "--source")
    extraction = base.outside_git(extraction, "--extraction")
    output = base.outside_git(output, "--output")
    if output == extraction or extraction in output.parents:
        raise ToolError("--output must not be inside the extraction folder, which stays unchanged.")
    if not source.is_file():
        raise ToolError(f"No file at {source}.")
    if not 1 <= max_pages <= API_PAGE_LIMIT:
        raise ToolError(f"--max-pages must be 1-{API_PAGE_LIMIT}, the limit of one Parse request.")
    report = read_json(extraction / "report.json", "extraction report")
    data = source.read_bytes()
    if report.get("source", {}).get("sha256") != sha256(data):
        raise ToolError("The report belongs to a different PDF.")
    selected, left_out = select_pages(report, added, excluded, only)
    summary = {"dryRun": True, "networkRequests": 0, "maxPages": max_pages,
               "selected": [{"pdfPage": n, "printedPage": verified_label(report, n), "reasons": r}
                            for n, r in selected.items()],
               "leftOut": [{"pdfPage": n, "reason": r} for n, r in left_out.items()]}
    if not selected:
        return {**summary, "result": "nothing_selected"}, None
    if len(selected) > max_pages:
        return {**summary, "result": "over_budget",
                "help": "Choose pages with --only, or raise --max-pages."}, None

    records = read_records(extraction)
    found = {json.dumps([r[name] for name in RECORD]) for r in records}
    if len(found) > 1:
        raise ToolError("The extraction mixes several books or chapters.")
    record = dict(zip(RECORD, json.loads(found.pop()))) if found else {k: v for k, v in (details or {}).items() if k in RECORD}
    if absent := [name for name in RECORD if record.get(name) in (None, "")]:
        raise ToolError(f"The extraction has no passages to copy details from. Also pass: {', '.join(absent)}.")
    manifest = {
        "version": 1, "sourceSha256": sha256(data), "language": LANGUAGES[record["language"]], "options": OPTIONS,
        "pages": [{"page_num": index, "pdfPage": page["pdfPage"], "printedPage": page["printedPage"],
                   "reasons": page["reasons"]} for index, page in enumerate(summary["selected"], 1)],
        "record": record,
    }
    manifest["cacheKey"] = cache_key(manifest)
    manifest["runId"] = manifest["cacheKey"][:16]
    run = output / "document-ai" / manifest["runId"]
    if (run / "job.json").exists() or (run / "submit.lock").exists():
        load_run(run)  # the mapping used for an upload must never change afterwards
        return {**summary, "result": "existing_run_kept", "run": str(run)}, run
    subset, total = make_subset(data, [p["pdfPage"] for p in manifest["pages"]])
    if total != report["measured"]["pdfPages"]:
        raise ToolError("The report and the PDF have different page counts.")
    manifest.update(subsetSha256=sha256(subset), sourcePath=str(source), extractionPath=str(extraction),
                    reportSha256=sha256((extraction / "report.json").read_bytes()), createdAt=now())
    write(run / "subset.pdf", subset)
    write(run / "manifest.json", manifest)
    return {**summary, "result": "planned", "run": str(run)}, run


def load_run(run):
    run = base.outside_git(run, "--run")
    manifest = read_json(run / "manifest.json", "manifest")
    try:
        numbers = [p["page_num"] for p in manifest["pages"]]
        originals = [p["pdfPage"] for p in manifest["pages"]]
        valid = (manifest["version"] == 1 and cache_key(manifest) == manifest["cacheKey"]
                 and numbers == list(range(1, len(numbers) + 1)) and originals == sorted(set(originals))
                 and all(p["printedPage"] is None or isinstance(p["printedPage"], str) for p in manifest["pages"])
                 and sha256((run / "subset.pdf").read_bytes()) == manifest["subsetSha256"])
    except (KeyError, TypeError, OSError) as error:
        raise ToolError(f"The run folder is incomplete: {error!r}") from error
    if not valid:
        raise ToolError("The manifest or subset.pdf was changed after planning. Plan again in a new folder.")
    return run, manifest


# --- Parse job ---------------------------------------------------------------------------------

def api_key():
    """The same two places as the voice app. The value is never printed or saved."""
    if value := os.environ.get("SARVAM_API_KEY", "").strip():
        return value
    with contextlib.suppress(OSError):
        for line in (Path.home() / ".sarvam" / "credentials").read_text(encoding="utf-8-sig").splitlines():
            name, _, value = line.partition("=")
            if name.strip() == "api_key":
                return value.strip()
    return ""


def make_client():
    try:
        import httpx
    except ImportError as error:
        raise ToolError("HTTPX is not available in this Python. See tools/textbook/README.md.") from error
    key = api_key()
    if not key:
        raise ToolError("No Sarvam key. Set SARVAM_API_KEY or ~/.sarvam/credentials as the main README explains.")
    return httpx.Client(headers={"api-subscription-key": key}, follow_redirects=False,
                        timeout=httpx.Timeout(REQUEST_SECONDS, connect=10.0))


def load_job(run):
    path = run / "job.json"
    return read_json(path, "job state") if path.exists() else None


def update_job(run, job, **changes):
    job.update(changes, updatedAt=now())
    write(run / "job.json", job)


def error_code(response):
    """Only the machine-readable code. Bodies are never logged."""
    with contextlib.suppress(ValueError, AttributeError):
        body = response.json()
        code = body.get("code") or (body.get("error") or {}).get("code")
        if isinstance(code, str) and re.fullmatch(r"[A-Za-z0-9_.-]{1,80}", code):
            return code
    return None


UNCERTAIN = ("The upload may or may not have created a job, so it will not be sent again. Look for {file} in the "
             "Sarvam dashboard, then run reconcile with --job-id, or with --confirm-no-job if there is none.")


def submit(run, manifest, http, permission, max_pages=1, simulated=False):
    """Send one POST, at most once. Every outcome that could have created a job blocks another one."""
    import httpx
    if len(manifest["pages"]) > max_pages:
        raise ToolError(f"The run has {len(manifest['pages'])} pages and --max-pages is {max_pages}.")
    if not permission or not permission.strip():
        raise ToolError("--permission must say who allowed these pages to be sent to Sarvam.")
    name = f"pages-{manifest['runId']}.pdf"  # lets a person find the job later
    lock = run / "submit.lock"
    try:
        os.close(os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY))
    except FileExistsError as error:
        raise Pending("Another submit is running or stopped early. " + UNCERTAIN.format(file=name)) from error
    # A crash from here on leaves the lock and the state "submitting", which both block another upload.
    previous = load_job(run)
    if previous and previous["state"] != "not_submitted":
        lock.unlink()
        if previous.get("jobId"):
            raise Pending(f"This run already has a job in state {previous['state']}. Use resume.")
        raise Pending(UNCERTAIN.format(file=name))
    # The key is kept after --confirm-no-job. If a job did exist, Sarvam returns it instead of a second one.
    key = (previous or {}).get("idempotencyKey") or str(uuid.uuid4())
    job = {"state": "submitting", "jobId": None, "idempotencyKey": key, "simulated": simulated,
           "permission": permission.strip(), "file": name, "pages": len(manifest["pages"]), "submittedAt": now()}
    update_job(run, job)
    code = None
    try:
        response = http.post(f"{API}/parse", headers={"Idempotency-Key": key},
                             files={"file": (name, (run / "subset.pdf").read_bytes(), "application/pdf")},
                             data={"language": manifest["language"], **manifest["options"]})
        status = response.status_code
        code = error_code(response) if status >= 400 else None
    except (httpx.ConnectError, httpx.ConnectTimeout, httpx.PoolTimeout) as error:
        # No connection was made, so nothing was sent.
        update_job(run, job, state="not_submitted", error=type(error).__name__)
        lock.unlink()
        raise Pending("Sarvam could not be reached and nothing was sent. Run submit again when ready.") from error
    except httpx.HTTPError as error:
        update_job(run, job, state="uncertain", error=type(error).__name__)
        lock.unlink()
        raise Pending(UNCERTAIN.format(file=name)) from error
    job_id = None
    if 200 <= status < 300:
        with contextlib.suppress(ValueError, AttributeError):
            job_id = response.json().get("job_id")
        if isinstance(job_id, str) and job_id.strip():
            update_job(run, job, state="submitted", jobId=job_id)
            lock.unlink()
            return job
    refused = 400 <= status < 500 and status not in (408, 409)
    # A refused request gets a new key, because the old one may be tied to the refusal.
    update_job(run, job, state="not_submitted" if refused else "uncertain", error=code, httpStatus=status,
               idempotencyKey=None if refused else key)
    lock.unlink()
    if refused:
        raise ToolError(f"Sarvam refused the upload: HTTP {status} {code or ''}. No job was created.")
    raise Pending(UNCERTAIN.format(file=name))


def retry_after(response, clock_now=None):
    value = response.headers.get("Retry-After", "").strip()
    if value.isdecimal():
        return float(value)
    with contextlib.suppress(ValueError, TypeError):
        moment = email.utils.parsedate_to_datetime(value)
        return max(0.0, (moment - (clock_now or datetime.now(timezone.utc))).total_seconds())
    return None


def get_json(http, url, deadline, sleep, clock):
    """GET with bounded retries. Returns None for a 409, which means that results are not ready."""
    import httpx
    failures = 0
    while True:
        remaining = deadline - clock()
        if remaining <= 0:
            raise Pending("Still waiting for Sarvam. Run resume later. It uses the saved job ID.")
        wait = None
        try:
            response = http.get(url, timeout=min(REQUEST_SECONDS, remaining))
        except httpx.TransportError as error:
            reason = type(error).__name__
        else:
            status = response.status_code
            if status == 200:
                try:
                    value = response.json()
                except ValueError as error:
                    raise Pending("Sarvam sent a reply that is not JSON. The job ID is saved. Try resume.") from error
                if not isinstance(value, dict):
                    raise Pending("Sarvam sent an unexpected reply. The job ID is saved.")
                return value
            if status == 409:
                return None
            if status != 429 and status < 500:
                raise ToolError(f"Sarvam answered HTTP {status} {error_code(response) or ''}. The job ID is saved.")
            reason, wait = f"HTTP {status}", retry_after(response)
        failures += 1
        if failures >= MAX_GET_FAILURES:
            raise Pending(f"Sarvam failed {failures} times ({reason}). The job ID is saved. Run resume later.")
        backoff = min(30, 2 ** failures) * random.uniform(0.5, 1.0)
        pause = max(backoff, wait or 0)
        if pause >= deadline - clock():
            raise Pending(f"Sarvam asked for a longer wait ({reason}). The job ID is saved. Run resume later.")
        sleep(pause)


def failure_codes(reply):
    documents = reply.get("documents")
    found = [reply.get("error")] + [d.get("error") for d in (documents if isinstance(documents, list) else ())
                                    if isinstance(d, dict)]
    return sorted({e["code"] for e in found if isinstance(e, dict) and isinstance(e.get("code"), str)})


def saved_response(run, job):
    """The cached result, or None. A changed file is an error, not a reason to fetch again."""
    if not job or not job.get("responseSha256"):
        return None
    try:
        data = (run / "response.json").read_bytes()
    except OSError as error:
        raise ToolError("The saved response.json is missing.") from error
    if sha256(data) != job["responseSha256"]:
        raise ToolError("response.json was changed after it was saved.")
    return json.loads(data)


def collect(run, http, wait_seconds=300, sleep=time.sleep, clock=time.monotonic):
    """Poll the saved job and store its result. Uses GET only."""
    job = load_job(run)
    if saved_response(run, job) is not None:
        return job
    if not job or not job.get("jobId"):
        raise Pending("There is no saved job ID to resume." + (
            " " + UNCERTAIN.format(file=job["file"]) if job and job["state"] in ("submitting", "uncertain") else ""))
    if job["state"] == "failed":
        raise ToolError(f"The job failed ({', '.join(job.get('errorCodes', [])) or 'no code'}). Keep the local text.")
    job_id, url = job["jobId"], f"{API}/{quote(job['jobId'], safe='')}"
    deadline, delay = clock() + wait_seconds, 2
    while True:
        reply = get_json(http, f"{url}/status", deadline, sleep, clock)
        state = None
        if reply is not None:
            state = reply.get("status")
            if reply.get("job_id") != job_id:
                raise ToolError("Sarvam returned the status of a different job.")
            if reply.get("pipeline") not in (None, "digitise"):
                raise ToolError("This job is not a Parse job.")
            if state in ("failed", "rejected"):
                update_job(run, job, state="failed", finalStatus=state, errorCodes=failure_codes(reply),
                           usage=reply.get("usage"))
                raise ToolError(f"The job was {state} ({', '.join(job['errorCodes']) or 'no code'}). Keep the local text.")
            if state in ("completed", "partially_completed"):
                result = get_json(http, f"{url}/results", deadline, sleep, clock)
                if result is not None:
                    if (result.get("job_id"), result.get("status"), result.get("type")) != (job_id, state, "digitise"):
                        raise ToolError("Sarvam returned an unexpected Parse result. Nothing was saved.")
                    for document in result.get("documents") or []:
                        if isinstance(document, dict):
                            document.pop("source_file", None)  # a signed link that opens the uploaded page
                    content = json.dumps(result, ensure_ascii=False, indent=2).encode("utf-8", "backslashreplace")
                    write(run / "response.json", content)
                    started = datetime.fromisoformat(job["submittedAt"])
                    update_job(run, job, state=state, usage=result.get("usage"), responseSha256=sha256(content),
                               secondsUntilCollected=round((datetime.now(timezone.utc) - started).total_seconds(), 1))
                    return job
            elif state not in ("pending", "running"):
                raise Pending("Sarvam reported an unknown job state. Hold this job for review.")
        remaining = deadline - clock()
        if remaining <= 0:
            raise Pending("Still waiting for Sarvam. Run resume later. It uses the saved job ID.")
        sleep(min(delay, remaining))
        delay = min(15, delay * 2)


def reconcile(run, http=None, job_id=None):
    """Record what a person found out about an uncertain upload. Never uploads."""
    job = load_job(run) or {"state": "submitting", "jobId": None, "idempotencyKey": None, "simulated": False,
                            "file": f"pages-{run.name}.pdf", "submittedAt": now()}
    lock = run / "submit.lock"
    if job["state"] not in ("submitting", "uncertain") and not lock.exists():
        raise ToolError(f"This run is in state {job['state']} and needs no reconciling.")
    if job.get("jobId"):
        pass  # the ID was saved and only the lock was left behind
    elif job_id:
        reply = get_json(http, f"{API}/{quote(job_id, safe='')}/status", time.monotonic() + 60, time.sleep,
                         time.monotonic)
        if not reply or reply.get("job_id") != job_id or reply.get("pipeline") not in (None, "digitise"):
            raise ToolError("Sarvam does not know that ID as a Parse job.")
        update_job(run, job, state="submitted", jobId=job_id, reconciled="job_id_entered_by_person")
    else:
        update_job(run, job, state="not_submitted", reconciled="person_confirmed_no_job")
    lock.unlink(missing_ok=True)
    return job


# --- Review ------------------------------------------------------------------------------------

def normalized(run, manifest):
    job = load_job(run)
    response = saved_response(run, job)
    if response is None:
        raise Pending("There is no saved Parse result yet.")
    return job, blocks.normalize(response, manifest, partial=job["state"] != "completed")


def local_page(manifest, number):
    folder = Path(manifest["extractionPath"])
    try:
        records = [r for r in read_records(folder) if r["pdfPage"] == number]
        raw = folder / "pages" / f"page-{number:04d}.txt"
        return records, raw.read_text(encoding="utf-8") if raw.is_file() else ""
    except (OSError, ValueError, KeyError) as error:
        raise ToolError(f"The local extraction cannot be read: {error}") from error


def previous_page(manifest, number):
    """What the local text says about the end of the page before. A suggestion only."""
    if number in {p["pdfPage"] + 1 for p in manifest["pages"]}:
        return {"known": False, "reason": "the page before is also in this run"}
    records, _ = local_page(manifest, number - 1) if number > 1 else ([], "")
    if not records:
        return {"known": False, "reason": "there is no local text for the page before"}
    # The two output files do not record their combined order, so any solution counts.
    last = next((r for r in records if r["kind"] == "solution"), records[-1])
    return {"known": True, "kind": last["kind"], "section": last["section"]}


def token_differences(local, candidate):
    """Numbers, signs and units are where a small reading error matters most."""
    def tokens(text):
        text = re.sub("[−–‒]", "-", text)
        return base.Counter(re.findall(r"-?\d+(?:\.\d+)?|[⁺⁻⁰¹²³⁴-⁹]+|[=×÷√<>≤≥°%₹]|(?<=\d )[A-Za-z]{1,3}\b", text))

    before, after = tokens(local), tokens(candidate)
    return sorted((before - after).elements()), sorted((after - before).elements())


def candidate_text(page):
    """Blocks in reading order with their numbers, which a reviewer uses in `starts`."""
    lines = []
    for block in page["blocks"]:
        order = "?" if block["order"] is None else block["order"]
        if block["parts"]:
            lines += [f"[{order} {block['role']}] {part}" for part in block["parts"]]
        else:
            note = ("not book text, a description written by Sarvam" if block["role"] in blocks.VISUALS else
                    "page furniture" if block["role"] in blocks.FURNITURE else "could not be used")
            lines.append(f"[{order} {block['role'] or 'no tag'}: {note}] {base.clean(str(block['text'] or ''))}")
    return "\n\n".join(lines) + "\n"


def render_pages(data, count):
    import pymupdf
    with pymupdf.open(stream=data, filetype="pdf") as doc:
        return [doc[index].get_pixmap(dpi=120).tobytes("png") for index in range(count)]


def write_review(run, manifest, render=render_pages):
    """Write comparison files. An existing decisions.json is never touched."""
    job, pages = normalized(run, manifest)
    pictures = render((run / "subset.pdf").read_bytes(), len(manifest["pages"]))
    index, template = [], []
    for entry, picture in zip(manifest["pages"], pictures):
        number = entry["pdfPage"]
        page, folder = pages[number], run / "review" / f"page-{number:04d}"
        records, raw = local_page(manifest, number)
        local = "\n\n".join(f"[{r['kind']} | {r['section'] or 'no section'}] {r['text']}" for r in records) or raw
        parts = [part for block in page["blocks"] for part in block["parts"]]
        plain = "\n\n".join(r["text"] for r in records) or raw
        only_local, only_sarvam = token_differences(plain, "\n".join(parts))
        words = [text.split() for text in (plain, " ".join(parts))]
        opening = previous_page(manifest, number)
        held = [] if page["problems"] else blocks.build_records(page, manifest)[2]
        seen = [base.clean(str(b["text"])) for b in page["blocks"] if b["role"] in ("page-number", "folio")]
        details = {
            "pdfPage": number, "page_num": entry["page_num"], "printedPage": entry["printedPage"],
            "printedPageSeenByParse": seen, "reasons": entry["reasons"], "problems": page["problems"],
            "checks": {name: blocks.CHECKS[name] for name in page["checks"]},
            "previousPage": opening, "blocksBeforeFirstHeading": sorted({h["block"] for h in held}),
            "localPassages": len(records), "localWords": len(words[0]), "candidateWords": len(words[1]),
            "wordSimilarity": round(difflib.SequenceMatcher(None, *words, autojunk=False).ratio(), 3),
            "numbersSignsAndUnitsOnlyInLocal": only_local, "numbersSignsAndUnitsOnlyInSarvam": only_sarvam,
            "candidateSha256": page["candidateSha256"], "localSha256": blocks.digest(records),
        }
        compare = (f"PDF page {number} | uploaded as page {entry['page_num']} | printed page "
                   f"{entry['printedPage'] or 'not verified'}\nParse result: "
                   f"{'SIMULATED' if job.get('simulated') else 'live'}\n"
                   f"Selected because: {', '.join(entry['reasons'])}\n"
                   f"Problems that block the Sarvam text: {', '.join(page['problems']) or 'none'}\nChecks:\n"
                   + "".join(f"  {name}: {blocks.CHECKS[name]}\n" for name in page["checks"])
                   + f"Only in local text: {' '.join(only_local) or '-'}\n"
                   f"Only in Sarvam text: {' '.join(only_sarvam) or '-'}\n"
                   f"\n===== LOCAL =====\n{local.strip() or '(nothing extracted)'}\n"
                   f"\n===== SARVAM CANDIDATE =====\n{candidate_text(page)}")
        write(folder / "original.png", picture)
        write(folder / "blocks.json", page)
        write(folder / "local.json", {"records": records})
        write(folder / "compare.txt", compare)
        index.append(details)
        template.append({"pdfPage": number, "source": "unresolved", "by": "", "reason": "Not reviewed yet",
                         "checked": [], "opening": None, "starts": [], "printedPage": entry["printedPage"],
                         "candidateSha256": details["candidateSha256"], "localSha256": details["localSha256"]})
    write(run / "review" / "index.json", {"runId": manifest["runId"], "simulated": bool(job.get("simulated")),
                                         "jobState": job["state"], "pages": index})
    decisions = {"runId": manifest["runId"], "decisions": template}
    own, last = run / "decisions.json", run / "review" / "decisions.template.json"
    # A file that nobody has edited is still the last template, so it can follow a new candidate.
    created = not own.exists() or (last.exists() and own.read_bytes() == last.read_bytes())
    write(last, decisions)
    if created:
        write(run / "decisions.json", decisions)
    return {"review": str(run / "review"), "decisionsCreated": created,
            "pages": [{k: d[k] for k in ("pdfPage", "problems", "blocksBeforeFirstHeading")} for d in index]}


def check_decision(entry, page, records):
    """Return (opening, starts, printed page) for an accepted page. Any doubt stops the build."""
    where = f"Decision for PDF page {page['pdfPage']}"
    if not isinstance(entry.get("by"), str) or not entry["by"].strip():
        raise ToolError(f"{where}: `by` must name the person who compared the page.")
    if entry.get("candidateSha256") != page["candidateSha256"] or entry.get("localSha256") != blocks.digest(records):
        raise ToolError(f"{where}: the text changed after the decision. Run review and decide again.")
    printed = entry.get("printedPage")
    if printed is not None and (not isinstance(printed, str) or not re.fullmatch(base.NUMBER, printed)):
        raise ToolError(f"{where}: printedPage must be the number printed on the page, as text, or null.")
    if page["printedPage"] is not None and printed != page["printedPage"]:
        raise ToolError(f"{where}: printedPage differs from the verified label {page['printedPage']}.")
    if entry["source"] == "local":
        if not records:
            raise ToolError(f"{where}: there is no local text to keep. Use unresolved.")
        return None, {}, printed
    if page["problems"]:
        raise ToolError(f"{where}: the Sarvam text is held: {', '.join(page['problems'])}.")
    checked = entry.get("checked")
    if not isinstance(checked, list) or (missing := [c for c in page["checks"] if c not in checked]):
        raise ToolError(f"{where}: `checked` must list {', '.join(page['checks'])}.")
    opening = entry.get("opening")
    if opening is not None and (not isinstance(opening, dict) or opening.get("kind") not in base.KINDS
                                or not isinstance(opening.get("section"), (str, type(None)))):
        raise ToolError(f"{where}: opening needs a valid kind and a section or null.")
    usable = {b["order"] for b in page["blocks"] if b["parts"]}
    starts = {}
    for start in entry.get("starts") or []:
        if (not isinstance(start, dict) or type(start.get("block")) is not int or start["block"] not in usable
                or start["block"] in starts or start.get("kind") not in base.KINDS):
            raise ToolError(f"{where}: each start needs the number of a text block, listed once, and a valid kind.")
        starts[start["block"]] = start["kind"]
    return opening, starts, printed


def build(run, manifest):
    """Write accepted pages to run/reviewed. Unresolved pages and unclear text go to quarantine only."""
    job, pages = normalized(run, manifest)
    data = read_json(run / "decisions.json", "decision file")
    entries = data.get("decisions")
    if data.get("runId") != manifest["runId"] or not isinstance(entries, list) or not all(
            isinstance(e, dict) for e in entries):
        raise ToolError("decisions.json belongs to another run or is not valid.")
    chosen = {}
    for entry in entries:
        number = entry.get("pdfPage")
        if type(number) is not int or number not in pages or number in chosen or entry.get("source") not in CHOICES:
            raise ToolError(f"Decision {number}: use a page of this run, once, with source {', '.join(CHOICES)}.")
        chosen[number] = entry
    accepted, quarantine, provenance, warnings, outcome = [], [], {}, [], {}
    for number, page in pages.items():
        entry = chosen.get(number) or {"source": "unresolved", "reason": "no decision"}
        outcome[number] = entry["source"]
        if entry["source"] == "unresolved":
            quarantine.append({"pdfPage": number, "block": None, "reason": entry.get("reason") or "unresolved",
                               "problems": page["problems"], "text": candidate_text(page)})
            continue
        records, _ = local_page(manifest, number)
        opening, starts, printed = check_decision(entry, page, records)
        about = {"runId": manifest["runId"], "pdfPage": number, "source": entry["source"], "by": entry["by"].strip()}
        if entry["source"] == "local":
            accepted += records
            provenance.update({r["sourceId"]: about for r in records})
            continue
        made, used, held = blocks.build_records(page, manifest, opening, starts, printed)
        accepted += made
        quarantine += held
        where = {b["order"]: {k: b[k] for k in ("order", "blockId", "layoutTag", "coordinates", "bboxNorm")}
                 for b in page["blocks"]}
        for source_id, orders in used.items():
            provenance[source_id] = {
                **about, "jobId": job["jobId"], "simulated": bool(job.get("simulated")), "page_num": page["page_num"],
                "imageWidth": page["imageWidth"], "imageHeight": page["imageHeight"],
                "candidateSha256": page["candidateSha256"], "normalizerVersion": blocks.NORMALIZER_VERSION,
                "blocks": [where[order] for order in orders]}
        if blocks.ends_in_solution(page, manifest, opening, starts):
            warnings.append(f"PDF page {number} ends inside a worked answer. Check the start of page {number + 1} "
                            "in the local extraction.")
    if len({r["sourceId"] for r in accepted}) != len(accepted):
        raise ToolError("Two passages produced the same sourceId. Nothing was written.")
    files = {"passages.jsonl": base.to_jsonl([r for r in accepted if r["kind"] != "solution"]),
             "solutions.jsonl": base.to_jsonl([r for r in accepted if r["kind"] == "solution"]),
             "quarantine.jsonl": base.to_jsonl(quarantine),
             "provenance.json": json.dumps(provenance, ensure_ascii=False, indent=2).encode("utf-8")}
    report = {"runId": manifest["runId"], "published": False, "simulated": bool(job.get("simulated")),
              "note": "Reviewed candidates only. Nothing here has been merged into the chapter or indexed.",
              "decisions": outcome, "passages": sum(r["kind"] != "solution" for r in accepted),
              "solutions": sum(r["kind"] == "solution" for r in accepted), "quarantined": len(quarantine),
              "warnings": warnings, "outputSha256": {name: sha256(content) for name, content in files.items()}}
    for name, content in files.items():
        write(run / "reviewed" / name, content)
    write(run / "reviewed" / "report.json", report)
    return report


# --- Command line ------------------------------------------------------------------------------

def page_reason(value):
    match = re.fullmatch(r"(\d+)=(.*\S.*)", value)
    if not match:
        raise argparse.ArgumentTypeError('use PAGE=REASON, for example "12=table columns lost"')
    return int(match[1]), match[2].strip()


def page_list(value):
    try:
        return set(base.line_numbers(value))
    except base.ExtractError as error:
        raise argparse.ArgumentTypeError("use PDF pages such as 7 or 7,19") from error


def parse_args(argv):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    planning = commands.add_parser("plan", help="dry run. No network calls")
    planning.add_argument("--source", type=Path, required=True, help="the original chapter PDF, outside Git")
    planning.add_argument("--extraction", type=Path, required=True, help="output folder of extract.py. Only read")
    planning.add_argument("--output", type=Path, required=True, help="a separate folder outside Git")
    planning.add_argument("--max-pages", type=int, default=1, help="page budget. Default 1")
    planning.add_argument("--add", type=page_reason, action="append", default=[], metavar="PAGE=REASON")
    planning.add_argument("--exclude", type=page_reason, action="append", default=[], metavar="PAGE=REASON")
    planning.add_argument("--only", type=page_list, help="keep only these selected pages, for example 7,19")
    for name in ("title", "edition", "level", "subject", "chapter"):
        planning.add_argument(f"--{name}", help="only needed if the extraction has no passages")
    planning.add_argument("--language", choices=tuple(LANGUAGES))
    planning.add_argument("--synthetic", action="store_true")
    for name, text in (("submit", "upload once. Costs credits"), ("resume", "collect a saved job"),
                       ("reconcile", "settle an uncertain upload"), ("review", "write comparison files"),
                       ("build", "apply decisions.json inside the run folder")):
        command = commands.add_parser(name, help=text)
        command.add_argument("--run", type=Path, required=True, help="run folder printed by plan")
        if name == "submit":
            command.add_argument("--approve-upload", action="store_true", help="confirm this paid upload")
            command.add_argument("--permission", default="", help="who allowed these pages to be sent to Sarvam")
            command.add_argument("--max-pages", type=int, default=1, help="page budget. Default 1")
        if name in ("submit", "resume"):
            command.add_argument("--wait", type=float, default=300, help="seconds to wait for the result")
        if name == "reconcile":
            group = command.add_mutually_exclusive_group(required=True)
            group.add_argument("--job-id", help="the ID found in the dashboard")
            group.add_argument("--confirm-no-job", action="store_true", help="a person found no such job")
    return parser.parse_args(argv)


def job_summary(job):
    return {key: job[key] for key in ("jobId", "state", "simulated", "pages", "usage", "secondsUntilCollected")
            if key in job}


def main(argv=None, client=make_client, simulated=False):
    for stream in (sys.stdout, sys.stderr):
        with contextlib.suppress(AttributeError):
            stream.reconfigure(encoding="utf-8")
    args = parse_args(argv)
    code = 0
    try:
        if args.command == "plan":
            details = {name: getattr(args, name) for name in RECORD}
            result, run = plan(args.source, args.extraction, args.output, args.max_pages, dict(args.add),
                               dict(args.exclude), args.only, details)
            code = 0 if run else (1 if result["result"] == "nothing_selected" else 2)
        else:
            run, manifest = load_run(args.run)
            if args.command == "submit":
                if not args.approve_upload:
                    raise ToolError("Nothing was sent. Uploading needs --approve-upload and --permission.")
                job = load_job(run)
                if saved_response(run, job) is None:
                    with client() as http:
                        if not (job and job.get("jobId")):
                            submit(run, manifest, http, args.permission, args.max_pages, simulated)
                        collect(run, http, args.wait)
                result = job_summary(load_job(run))
            elif args.command == "resume":
                job = load_job(run)
                if saved_response(run, job) is None:
                    if not (job and job.get("jobId")):
                        collect(run, None)  # explains what is missing
                    with client() as http:
                        collect(run, http, args.wait)
                result = job_summary(load_job(run))
            elif args.command == "reconcile":
                if args.job_id:
                    with client() as http:
                        result = job_summary(reconcile(run, http, args.job_id))
                else:
                    result = job_summary(reconcile(run))
            elif args.command == "review":
                result = write_review(run, manifest)
            else:
                result = build(run, manifest)
    except Pending as error:
        print(f"on hold: {error}", file=sys.stderr)
        return 3
    except (ToolError, OSError) as error:
        print(f"error: {error}", file=sys.stderr)
        return 2
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return code


if __name__ == "__main__":
    sys.exit(main())
