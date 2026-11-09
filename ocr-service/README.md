# MedPilot OCR Service

Local service for **Module 1: Report Digitalization & OCR**. It reads lab reports (JPG, PNG, WEBP, PDF)
and returns structured results with abnormal flags. Everything runs locally on CPU — no Colab needed.

- **Digital PDFs** are read from their embedded text layer (exact, 100% confidence).
- **Scanned PDFs and images** use PaddleOCR (PP-OCRv4, English) by default. An optional
  PaddleOCR-VL-1.6 document vision-language model can be enabled for comparison; PP-OCRv4
  remains the fallback.
- A rule-based parser groups words into rows, extracts test / value / unit / reference range, maps
  name variants to standard names (`catalog.py`), and flags values as `normal`, `low`, `high`
  or `unknown` (no range available). If the report prints no range, a sex- and unit-matched adult
  default from the catalog is used.

## Setup (once)

Requires **Python 3.10** (PaddlePaddle 2.6 does not support 3.13).

```powershell
cd ocr-service
py -3.10 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
```

## Run

```powershell
cd ocr-service
.venv\Scripts\python -m uvicorn app:app --host 127.0.0.1 --port 8002
```

The first start downloads the OCR models (~15 MB) to `%USERPROFILE%\.paddleocr`.
The backend reaches it at `OCR_SERVICE_URL` (default `http://localhost:8002`).

With Docker: `docker compose --profile ocr up --build` (needs `OCR_API_KEY` in `.env`; the models live in the `ocr-models` volume).

**Authentication.** Set `OCR_API_KEY` for the service and the same value as `OCR_SERVICE_API_KEY` in `backend/.env`. With a key set,
`POST /extract` and `POST /evaluate` need the header `X-OCR-Key` (constant-time comparison, `401` otherwise) and `GET /health` stays open for health
checks. With no key the service is open and logs a warning at start-up: only acceptable on a developer's machine. These endpoints take patient lab
reports, so never expose the service without a key.

**Memory.** PaddlePaddle on CPU is memory-hungry: about 4 GB for a full-page scan at the default detection size (`OCR_DET_LIMIT_SIDE=1024`), more at larger sizes
(measured: 5.6 GB at 1280, over 6 GB at 1600). The compose file caps the container (`OCR_MEM_LIMIT`, default 5g) so one heavy scan cannot take down the other
services; if it is killed it restarts. A machine or Docker VM with less than about 6 GB free will struggle. Typical time is 6-11 s per report (the report's budget is 10 s).

Tests: `python -m pytest -q` (they replace the OCR engine with a stub, so no models are needed).

## Optional vision model

The default remains `OCR_ENGINE=paddle` until the vision model beats PP-OCRv4 on a representative,
manually verified, de-identified holdout set. The optional model runs locally; its weights must be
downloaded on first use. CPU inference can be slow and memory-intensive. When vision is enabled,
the existing PP-OCRv4 model may also need to load for fallback, so verify available RAM on the
deployment computer. The VLM does not provide calibrated token confidence; confidence is returned
as `null` rather than estimated.

Install the base OCR requirements first, then install CPU PyTorch and the optional runtime in the
same OCR-service Python environment:

```powershell
cd ocr-service
.venv\Scripts\python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv\Scripts\python -m pip install -r requirements-vision.txt
$env:OCR_ENGINE = "vision"
$env:OCR_VISION_MODEL = "PaddlePaddle/PaddleOCR-VL-1.6"
.venv\Scripts\python -m uvicorn app:app --host 127.0.0.1 --port 8002
```

`GET /health` reports the configured and active provider, whether it loaded, and whether the PaddleOCR
fallback has loaded. `POST /extract` keeps its existing response contract; `source` identifies
vision or fallback when processing scanned pages. Digital PDF pages continue to use embedded text.
The service falls back to PP-OCRv4 if the optional runtime/model is unavailable, inference fails,
or the VLM produces no parseable result rows. A plausible but incorrect extracted number will not
necessarily trigger fallback; receptionist review remains required.

### Vision-model benchmark

Use only authorized, de-identified reports and manually verified ground truth stored locally and
excluded from Git. Keep reports and the JSONL manifest outside the repository. Each non-empty
manifest line describes one report; its `file` path is relative to the manifest:

```json
{"file":"reports/report-001.png","sex":"FEMALE","rows":[{"testName":"Hemoglobin","value":"13.2","qualifier":"","unit":"g/dL","referenceRange":"12.0 - 16.0"}]}
```

Every expected row needs `testName`, `value`, `unit`, and `referenceRange`; `qualifier` is optional.
Use canonical test names and the exact printed value, unit, and reference range in the labels.
The script runs both providers directly (without automatic fallback), then prints per-field
normalized exact-match rates for test name, value, qualifier, printed unit, and reference range,
test-name row recall, and latency. It does not save images, labels, or predictions:

```powershell
cd ocr-service
.venv\Scripts\python benchmark_vision.py --manifest C:\private\ocr-benchmark\manifest.jsonl
```

Split evaluation data by report template/source lab to reduce near-duplicate leakage. Numeric
value or unit regressions block promotion. No accuracy claim or default change is justified until
the benchmark has been run on a representative held-out set and the project has agreed on its
acceptance threshold.

## Endpoints

- `GET /health`
- `POST /extract` — multipart `file`, optional `sex` (`MALE`/`FEMALE`). Returns
  `{ metadata, confidence, rows, rawText, pages, pagesTotal, truncated, source }`. `pages` is how many pages were read, `pagesTotal` how many the PDF has
  (`truncated` is true when the rest was left unread). Each row also carries `qualifier` (`<`, `>`, `<=`, `>=` or null, with `numericValue` the number printed
  next to it), `unitRecognised`, `unitSource` (`report`, `catalogue` or null) and `printedUnit`: a printed unit that is not a known unit is never shown as the
  unit; the catalogue's unit stands in (`unitSource: "catalogue"`, the reviewer must confirm) or, if the catalogue has none, the unit is left empty.
  Returns `400` for an image over `OCR_MAX_PIXELS`, and `503` with `Retry-After` when more than `OCR_MAX_WAITING` scans are already waiting (one scan runs at a time).
- `POST /evaluate` — `{ rows, sex }`. Re-derives names, ranges and flags for reviewer-edited rows;
  the backend calls this when a report is saved so flagging logic lives in one place. A value that looks like a number but is not one
  (`nan`, `inf`, `1e5`, `1_000`, `1,5`) is refused with `422`; blanks and words such as `Negative` are accepted.

## Tuning (environment variables)

| Variable | Default | Purpose |
|---|---|---|
| `OCR_DET_LIMIT_SIDE` | `1600` | Max image side for text detection. Raise for very small print (slower). |
| `OCR_PDF_DPI` | `220` | Render resolution for scanned PDF pages. |
| `OCR_MAX_PDF_PAGES` | `5` | Pages read per PDF. |
| `OCR_MAX_PIXELS` | `40000000` | Largest image decoded, and the cap on a rendered PDF page (its render dpi is lowered to fit). |
| `OCR_MAX_WAITING` | `2` | Scans allowed to wait behind the running one before `503`. |
| `OCR_ENGINE` | `paddle` | `paddle` or optional `vision`; any other value is rejected. |
| `OCR_VISION_MODEL` | `PaddlePaddle/PaddleOCR-VL-1.6` | Hugging Face model ID used by the optional vision engine. |
| `OCR_VISION_MAX_NEW_TOKENS` | `2048` | Upper bound on generated OCR tokens per scanned page. |

To support a new test or name variant, add it to `TESTS` in `catalog.py`.
