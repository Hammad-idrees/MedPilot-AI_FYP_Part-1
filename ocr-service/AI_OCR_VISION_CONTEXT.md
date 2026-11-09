# AI implementation context: lab-report vision OCR

## Purpose and current architecture

MedPilot's OCR service is `ocr-service/app.py`, a FastAPI service used by `backend/services/labReportService.js`. It receives an uploaded lab report and returns `{ metadata, confidence, rows, rawText, pages, pagesTotal, truncated, source }`. Digital PDFs should continue to use PyMuPDF embedded text. The existing scanned-page recognizer is PaddleOCR PP-OCRv4 (`paddlepaddle==2.6.2`, `paddleocr==2.9.1`).

`ocr-service/lab_parser.py` turns positioned OCR words into report rows, normalizes names/units with `catalog.py`, and computes status/ranges using `evaluate_row`. `/evaluate` must remain the single server-side evaluation path for reviewed edits. The receptionist is responsible for reviewing extracted fields before saving.

## Vision-model target

The optional document VLM is `PaddlePaddle/PaddleOCR-VL-1.6` using its Transformers interface (`AutoProcessor`, `AutoModelForImageTextToText`, OCR task prompt). It is distinct from PP-OCRv4, although it is from the PaddlePaddle project. Load it lazily and use CPU float32 unless the runtime is explicitly configured otherwise. Cap image resolution and generation length to bound CPU time and memory. Optional VLM dependencies must be isolated from the existing PaddleOCR environment because package/runtime versions differ.

## Non-negotiable behavior

- Do not remove the existing PP-OCRv4 engine; keep it as fallback.
- Do not change the public `/extract` and `/evaluate` contracts without updating the backend bridge and tests.
- Continue to read digital PDF text directly.
- Never infer, synthesize, or "correct" a printed clinical number. Do not use the VLM to determine reference ranges or clinical flags.
- Preserve the report's visible row text and mapping; missing vision-model token confidence must stay `null`/unavailable, not be represented as a made-up percentage.
- Keep patient report bytes and benchmark data local. Use only approved de-identified samples for comparisons; never commit sample reports or labels containing PHI.
- Require receptionist review before storage/verification.
- Log the selected provider and fallback reason without logging uploaded content, filenames, patient identifiers, or secrets.
- Fallback on missing optional dependencies, model load/inference errors, or no parseable result rows. A successful response from a VLM is not proof of correct extraction.

## Accuracy gate

There is no established evidence that PaddleOCR-VL is more accurate on MedPilot data yet. Public benchmarks do not prove lab-result field accuracy. Do not state that the new model is "better" until the benchmark script is run on a representative manually labeled dataset with a held-out split. Report exact match separately for test names, numeric/qualitative values, units, and printed reference ranges. Any regression in values or units blocks promotion. Keep PP-OCRv4 as default unless the agreed gate passes.

## Key code areas

- `app.py`: image/PDF dispatch, provider selection, fallback, `/extract`, `/health`.
- `vision_model.py`: lazy VLM loading, inference, output normalization; keep optional imports inside the load path.
- `lab_parser.py`: existing row parsing, catalog mapping, and clinical range/status evaluation.
- `benchmark_vision.py`: local benchmark manifest reader and per-field comparison report.
- `catalog.py`: test aliases and units; extend only for verified report-name variants.
- `test_service.py` and new vision-specific tests: model stubs, fallback, no-confidence, and contract behavior.
- `README.md`, `OCR_VISION_SETUP.txt`, `OCR_VISION_IMPLEMENTATION_PLAN.md`: operator, AI, and implementation guidance.

## Expected integration steps

1. Keep runtime packages optional and version-isolated.
2. Add the vision adapter and convert recognized lines/tables into existing parser input without fabricating confidence.
3. Expose engine identity in response/health metadata while preserving compatibility with the backend.
4. Use PaddleOCR fallback for availability/no-row failures.
5. Run tests without downloading model weights; stub the VLM in automated tests.
6. Benchmark locally on de-identified reports before changing the deployment default.
