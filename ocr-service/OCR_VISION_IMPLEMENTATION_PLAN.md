# OCR vision-model implementation plan

## Goal

Use PaddleOCR-VL-1.6, a document vision-language model, as the preferred reader for scanned lab-report pages. Keep the existing PP-OCRv4 pipeline as an explicit fallback. Preserve digital-PDF text extraction, the report API response shape, catalog normalization, server-side reference-range and flag evaluation, and receptionist review.

## Accuracy requirement and release gate

The new model must not be described as more accurate until it beats the current pipeline on a representative, manually verified, de-identified holdout set. Public document-benchmark scores do not establish accuracy on MedPilot lab reports.

The implementation will:

1. Keep the model selectable by configuration and report the active model in `source` and `/health`.
2. Fall back to PP-OCRv4 when the vision model cannot load, throws an inference error, or produces no parseable result rows.
3. Add a reproducible benchmark format and field-level exact-match metrics for test name, printed value, unit, and reference range.
4. Require the benchmark gate to pass before enabling the model as the default in a deployment. If the gate is not met, keep PP-OCRv4 as the default while retaining an opt-in vision-model path.

Runtime fallback is for availability and empty/invalid extraction only; it cannot detect every plausible-looking wrong digit. Human verification remains mandatory.

## Steps

1. **Inspect current extraction boundaries** — preserve `POST /extract`, digital PDF extraction, `parse_report`, `/evaluate`, catalog mapping, and reviewer workflow.
2. **Add an isolated optional model adapter** — load PaddleOCR-VL through Transformers only when configured; keep existing service dependencies and PP-OCRv4 available without the optional model package.
3. **Convert document-model output to parser input** — preserve line/table rows when converting recognized document text; do not fabricate calibrated confidence scores.
4. **Wire primary and fallback paths** — use the configured engine for scanned pages; retry with PP-OCRv4 on model unavailability, inference errors, or zero parsed rows; return the engine path in response metadata.
5. **Add benchmark tooling** — use a JSONL manifest and local, de-identified images; compare per-field exact matches against manually verified labels and report speed. Do not commit patient reports.
6. **Document setup and operations** — provide AI implementation context, human-readable setup notes, model resource caveats, fallback configuration, and the accuracy gate.
7. **Validate** — run existing OCR service tests plus adapter/fallback tests; run the benchmark on approved de-identified data before enabling the vision model by default.

## Completion criteria

- Existing PDF/text and PP-OCRv4 behavior remains available.
- Vision-model output maps into existing rows without calculating clinical flags or inventing reference ranges.
- Any missing optional model/runtime causes a clear log and a usable PaddleOCR fallback.
- Benchmark reports field-level metrics against PaddleOCR on held-out, de-identified reports.
- The vision model is made default only after it measurably outperforms PaddleOCR on the chosen acceptance metric and does not regress critical value/unit fields.
