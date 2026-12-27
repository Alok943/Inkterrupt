# Textbook chapter extractor

Turns one text-based chapter PDF that you supply and are permitted to use into JSONL passages that keep their page references. `extract.py` runs offline. It does no OCR, embeddings or retrieval.

## Requirement

Python 3.11 or later with PyMuPDF, tested with 1.28.2. This is an optional dependency of this tool only. It is not in `pyproject.toml`, and the project `.venv` stays unchanged. PyMuPDF is licensed under AGPL or a commercial licence, so check that before bundling it with a product. If no local Python has it, create a separate environment outside the repository and install `pymupdf` there.

## Run

```powershell
python tools/textbook/extract.py --source "C:\path\outside\git\chapter.pdf" --output "C:\path\outside\git\motion-out" --title "Book title" --edition "Edition on the book" --level 9 --subject Science --chapter Motion --language en
```

Use `--pages 5-20` to read one chapter from a larger PDF. Add `--synthetic` for generated test data and `--overwrite` to replace earlier results. Paths inside a Git checkout are refused. Exit codes are 0 for success, 1 when no passage was extracted and 2 for an input error.

To try it without a book, run `python tools/textbook/make_fixture.py "C:\path\outside\git\demo.pdf"` first.

## Output

| File | Contents |
|---|---|
| `passages.jsonl` | Explanations, examples and exercises |
| `solutions.jsonl` | Explicit solutions only. Never show these to students |
| `pages/page-NNNN.txt` | Unedited text of each PDF page, for checking |
| `report.json` | Measured counts, separate estimates, flags and approval for each page, and hashes of the output files |

Records match `docs/reference-example.json`. `sourceId` combines the PDF's SHA-256, the PDF page and a hash of the passage text. Renaming the file or correcting its metadata keeps the IDs. A different PDF file changes them all, and a change to passage boundaries changes the affected ones.

`printedPage` comes only from a number printed in the header or footer. PDF page labels are listed in the report but never used to fill it.

## Check before use

Read `pagesNeedingReview` in the report and compare those pages with the PDF. An empty list means that every page was compared, not that it is correct. Pages are ready to use only when a person has approved them, and they are then listed under `approval.pages.approved`. [REVIEW.md](REVIEW.md) explains how to record that.

- **Formulas and figures:** text loses the layout of fractions, subscripts and diagrams. Superscripts marked in the PDF become Unicode superscripts. Some stacked fractions are flagged, but not all.
- **Hindi:** many PDFs use old fonts or damaged character maps. Those pages are withheld, not repaired.
- **Kinds and sections:** these come from headings, font size and labels such as "Example" and "Solution". An answer without a label cannot be recognised and stays in the student file. Activities, captions and tables are kept as ordinary text.
- **Solutions:** text after a solution stays withheld until the next heading, example or exercise label. This can also withhold some ordinary text.
- **Order:** column order is inferred and flagged. Sidebars can still interrupt a paragraph.

## Correct a chapter

Add `--review-files` to get numbered lines and a picture of each page. Record corrections in a JSON file outside Git and pass it with `--review`. Edits can move, sort or drop lines, mark headings and rebuild table rows. A formula edit must reuse the same letters, digits and signs, and a symbol edit must keep their order, so no wording can be added. [REVIEW.md](REVIEW.md) has the full steps for a person or an agent.

## Recover a missed page with Sarvam Parse (optional)

`document_ai.py` prepares pages that the extractor could not read, sends them to [Sarvam Parse](https://docs.sarvam.ai/api-reference/doc-ai/job/parse) only when told to, and writes a comparison for a person to judge. The offline extractor stays the default. The automated tests use simulated replies. One live run, on one clean synthetic page, returned every word correctly. Real textbook pages, ruled tables, figures and Hindi have not been tried.

To see every step without a key or a network connection:

```powershell
python tools/textbook/document_ai_demo.py "C:\path\outside\git\document-ai-demo"
```

It needs PyMuPDF, and HTTPX 0.28 or later for `submit`, `resume`, `reconcile` and the demo. Each command prints what it did.

| Command | What it does | Network |
|---|---|---|
| `plan` | Lists the selected pages with reasons, checks the page budget (`--max-pages`, default 1) and writes a manifest and a PDF of only those pages | None |
| `submit` | Uploads that PDF once. Needs `--approve-upload`, `--permission "who allowed it"` and the Sarvam key that the main README describes. Costs credits | One upload, then reads |
| `resume` | Collects a saved job | Reads, or none if the result is saved |
| `reconcile` | Settles an upload whose outcome is unknown, after a person has looked in the Sarvam dashboard | One read, or none |
| `review` | Writes the page picture, both texts, the ordered blocks and `decisions.json` | None |
| `build` | Applies the decisions and writes `reviewed/` in the run folder. It does not change the chapter | None |

```powershell
python tools/textbook/document_ai.py plan --source "C:\path\outside\git\chapter.pdf" --extraction "C:\path\outside\git\motion-out" --output "C:\path\outside\git\recovery"
```

Use `--add "12=table columns lost"` for a page that a reviewer noticed, `--exclude "19=watermark only"` to leave one out and `--only 7` to keep some of the selection. The other commands take `--run` with the folder that `plan` prints. Exit codes are 0 for success, 1 when no page was selected, 2 for an error or a budget that is too small, and 3 when a person or more time is needed.

In `decisions.json`, every page starts as `unresolved` and stays out of the results. To accept one, read `review/page-NNNN/compare.txt` beside `original.png`, then set:

| Field | Value |
|---|---|
| `source` | `sarvam`, `local` or `unresolved` |
| `by` | Who compared the page |
| `checked` | Each check named in `compare.txt`, once it is done |
| `printedPage` | The number you can see on the page, as text, or `null` |
| `opening` | `{"kind": "explanation", "section": null}` for text before the first heading. Without it that text goes to `quarantine.jsonl`, because it may be the end of a worked answer |
| `starts` | `[{"block": 5, "kind": "solution"}]` where a kind changes without a label |

Parse writes its own descriptions of pictures. They are shown in the comparison but never become passages.

## Test

```powershell
$env:TEXTBOOK_PYTHON = "C:\path\to\python-with-pymupdf\python.exe"; .venv\Scripts\python.exe -m pytest tests/test_textbook_extract.py tests/test_document_ai.py -q
```

Without `TEXTBOOK_PYTHON` the tests try `python` on PATH. PDF tests are skipped if neither has PyMuPDF.
