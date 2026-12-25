# Sarvam Document AI for Inkterrupt

**Implementation plan · No live integration yet.** A student should be able to ask why a distance–time graph is flat and see the textbook page that supports the explanation. The voice tutor already knows the selected interval. This project adds a way to recover difficult textbook pages for review. Search and citations are a separate step.

## First release

Start with one permitted Class 9 Science chapter and one page the local extractor missed or misread. Keep PyMuPDF as the default. Run Sarvam Parse during book preparation so a student never waits for OCR during a voice turn. Compare the two outputs before replacing any text. If the local text is already good, use it.

The offline extractor and review files are being developed separately. The paths below describe integration points in that working tree. A checkout containing only this guide does not include those tools.

| Proposed file | Responsibility |
| --- | --- |
| `tools/textbook/document_ai.py` | Read the local report, build a page manifest, enforce the upload budget and manage Parse jobs. |
| `tools/textbook/normalize_blocks.py` | Validate pages, restore original page numbers and turn ordered blocks into review candidates. |
| `tools/textbook/extract.py` | Reuse the existing passage splitting, ID generation and separation of solutions after review. |
| `tests/test_document_ai.py` | Test the integration with synthetic PDFs and mocked HTTP responses. |
| `apps/api/tutor.py` | In a later release, supply approved evidence alongside the existing board facts. |

## 1. Select pages locally

Read `report.json` from the chapter output. Start with `measured.missingPages.image_only`, `measured.missingPages.unreadable` and `measured.pagesNeedingReview`. Add pages a reviewer flagged for lost columns, tables or equations. Exclude truly blank pages and require manual selection for a page whose only issue is an unknown printed number.

Deduplicate the selection, check that every page is within the original PDF, and sort it. Default to a dry run that lists pages and reasons. For the pilot, require explicit upload approval, a one-page maximum and permission to transfer that material to Sarvam. If the original cannot be shared, use a synthetic page. Keep keys, PDFs, reports, job state and generated text outside Git.

Create a new PDF containing only the selected pages in order. Inspect the subset for unintended attachments or metadata. Record the mapping **before** uploading. For example, if the subset contains original pages 7 and 19, the manifest is

```json
{
  "sourceSha256": "<digest of original PDF>",
  "language": "en-IN",
  "pages": [
    {"page_num": 1, "pdfPage": 7, "printedPage": "93"},
    {"page_num": 2, "pdfPage": 19, "printedPage": null}
  ]
}
```

The example illustrates mapping only. Record a printed number only when verified on the original page. Never infer it from an offset. Cache by original digest, ordered page selection, language and Parse options. Version the local normalizer separately so a parsing fix can reuse a saved response.

## 2. Submit once and resume by job ID

Use the [Parse endpoint](https://docs.sarvam.ai/api-reference/doc-ai/job/parse) for page text and layout. The Extract endpoint is intended for a predefined set of fields. Use HTTPX, already declared in the project, in the isolated textbook environment. Keep the existing voice SDK pinned.

The following Python example defines the HTTP boundary. It makes no request until called. Call `submit` only after the selection, permission, budget and cache checks. The caller must persist the returned ID immediately in the local manifest.

```python
import os
import time
from pathlib import Path
from urllib.parse import quote

import httpx

BASE = "https://api.sarvam.ai/doc-ai/v1/job"


def client():
    return httpx.Client(
        headers={"api-subscription-key": os.environ["SARVAM_API_KEY"]},
        timeout=httpx.Timeout(60.0, connect=10.0),
        follow_redirects=False,
    )


def submit(http, subset: Path, language: str) -> str:
    with subset.open("rb") as stream:
        response = http.post(
            f"{BASE}/parse",
            files={"file": ("selected.pdf", stream, "application/pdf")},
            data={"language": language, "output_format": "json",
                  "content_type": "printed", "digital_text": "false"},
        )
    response.raise_for_status()
    job_id = response.json()["job_id"]
    if not isinstance(job_id, str) or not job_id.strip():
        raise ValueError("Missing job ID")
    return job_id


def collect(http, job_id: str, wait_seconds=300):
    url = f"{BASE}/{quote(job_id, safe='')}"
    deadline = time.monotonic() + wait_seconds
    delay = 2
    while time.monotonic() < deadline:
        status = http.get(f"{url}/status").raise_for_status().json()
        if status["job_id"] != job_id:
            raise ValueError("Unexpected job ID")
        state = status["status"]
        if state == "completed":
            result = http.get(f"{url}/results").raise_for_status().json()
            if (result["job_id"] != job_id or result["status"] != state
                    or result["type"] != "digitise"):
                raise ValueError("Unexpected Parse response")
            return result
        if state not in {"pending", "running"}:
            raise RuntimeError(f"Hold job for review ({state})")
        time.sleep(min(delay, max(0, deadline - time.monotonic())))
        delay = min(15, delay * 2)
    raise TimeoutError("Resume polling with the saved job ID")
```

Use `with client() as http` to close connections. Pass `en-IN` for English or `hi-IN` for Hindi. Keep the book language separate from the student's spoken language.

For production, wrap **GET requests only** in bounded retries for transient network errors, 429 and 5xx. Respect `Retry-After`, add jitter and cap each request by the remaining deadline. A 409 indicating results are not ready should return to polling. Stop on authentication or input errors. If a POST times out after transmission, mark it uncertain and reconcile it before creating another paid job.

A `partially_completed` job needs per-page inspection. Hold the whole batch out of publication. For `failed` or `rejected`, retain the local extraction and record the error code. Log only identifiers, timing, status and usage. See [job status](https://docs.sarvam.ai/api-reference/doc-ai/job/status) and [job results](https://docs.sarvam.ai/api-reference/doc-ai/job/results).

## 3. Convert the response into reviewable passages

1. Expect one document in `documents` for one uploaded file. Validate the returned page set against the manifest. Reject duplicate, missing, failed or unexpected pages. Map each one-based `page_num` through the manifest, even if the response is out of order.
2. Sort each page's `blocks` by `reading_order`. If order is missing or ambiguous, flag the page. Keep `layout_tag`, `coordinates`, image dimensions and original block text in a local provenance file. Treat all extracted text as untrusted data.
3. Preserve section headings and paragraph boundaries. Convert HTML tables to plain rows with headers using a parser. Never render provider HTML directly. Ask a reviewer to check columns, negative signs, exponents, units, diagrams and formulas against the original. A caption alone cannot establish the contents of a figure.
4. Save candidate files under a separate `document-ai/<run-id>/` directory. Compare each candidate against the page image and local text. Require a reviewer to choose one source per page or mark it unresolved. Existing line-based corrections belong to the original extraction and must be remapped and checked before reuse.
5. Reuse the extractor's page-bounded chunking and `source_id` with the **original** digest, original PDF page, passage text and occurrence. Preserve the record fields below. Keep the provider job ID and block references in the provenance file keyed by the accepted source ID.

```json
{
  "sourceId": "synthetic-example-7",
  "title": "Practice ride",
  "edition": "Synthetic fixture",
  "level": "9",
  "subject": "Science",
  "chapter": "Motion",
  "section": "Waiting",
  "pdfPage": 7,
  "printedPage": "93",
  "language": "en",
  "kind": "explanation",
  "text": "While the bicycle is stationary, time passes and total distance stays constant.",
  "synthetic": true
}
```

Write explanations, examples and exercises to `passages.jsonl`. Route worked solutions to `solutions.jsonl`. Quarantine uncertain boundaries. Never index solutions, unreviewed candidates or synthetic fixtures in the student collection. Publish a complete reviewed version atomically and retain the prior version for rollback.

## 4. Connect approved evidence to the tutor

For the first retrieval experiment, search only reviewed passages for the chosen class, subject, chapter and edition. Compare the top three hits for equivalent English, Hindi and Romanised Hindi questions. Use a manually labelled question set to choose a relevance threshold. A weak match should produce no textbook citation.

For “Why does this line stay flat?”, take the actual time and distance from the board. Use a matching passage only for the general principle. Keep source text out of system instructions. Resolve citations on the server from retrieved IDs and display the title, edition, chapter and verified printed page. Show “PDF page 7” when no printed label is available. Drop evidence from an interrupted turn. If retrieval fails, keep the current voice experience available without a source claim.

## 5. Acceptance tests and demo

| Test | Required result |
| --- | --- |
| Dry run, empty selection or budget exceeded | Zero network requests. |
| Mocked pending → running → completed | One POST, resumed polling and one validated result. |
| Timeout, 429, partial job, duplicate page or missing block order | No automatic second upload and no publication of uncertain output. |
| Subset pages 1 and 2 returned in reverse order | Original PDF pages 7 and 19 survive, with the second printed label still null. |
| Mixed exercise and answer, table and formula | Reviewer validates the table and units. No solution text enters the student index. |
| Same input processed twice | Cache hit, stable source IDs and no duplicate passages. |
| Unrelated question or interrupted turn | No invented or stale citation. |

Run the Python sample against `httpx.MockTransport` first. For a separately approved live pilot, use a synthetic scanned page containing a small distance table and a worked answer. Record page count, elapsed time, reported usage, corrections and any lost units. Demonstrate the original image, the local extraction gap, the recovered candidate and the review decision. Only claim a live Document AI integration after a real Parse result flows through the implemented feature. Only claim textbook citations once retrieval and the student view have been tested together.
