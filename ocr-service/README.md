# MedPilot OCR Service

Local service for **Module 1: Report Digitalization & OCR**. It reads lab reports (JPG, PNG, WEBP, PDF)
and returns structured results with abnormal flags. Everything runs locally on CPU — no Colab needed.

- **Digital PDFs** are read from their embedded text layer (exact, 100% confidence).
- **Scanned PDFs and images** go through PaddleOCR (PP-OCRv4, English).
- A rule-based parser groups words into rows, extracts test / value / unit / reference range, maps
  name variants to standard names (`test_catalog.py`), and flags values as `normal`, `low`, `high`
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

## Endpoints

- `GET /health`
- `POST /extract` — multipart `file`, optional `sex` (`MALE`/`FEMALE`). Returns
  `{ metadata, confidence, rows, rawText, pages, source }`.
- `POST /evaluate` — `{ rows, sex }`. Re-derives names, ranges and flags for reviewer-edited rows;
  the backend calls this when a report is saved so flagging logic lives in one place.

## Tuning (environment variables)

| Variable | Default | Purpose |
|---|---|---|
| `OCR_DET_LIMIT_SIDE` | `1600` | Max image side for text detection. Raise for very small print (slower). |
| `OCR_PDF_DPI` | `220` | Render resolution for scanned PDF pages. |
| `OCR_MAX_PDF_PAGES` | `5` | Pages read per PDF. |

To support a new test or name variant, add it to `TESTS` in `test_catalog.py`.
