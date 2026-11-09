"""Compare OCR providers against a local, manually verified JSONL manifest."""

import argparse
import json
import re
import statistics
import time
from collections import Counter, defaultdict
from pathlib import Path

import app

FIELDS = {
    "testName": "testName",
    "value": "value",
    "qualifier": "qualifier",
    "unit": "printedUnit",
    "referenceRange": "referenceRange",
}


def normalize(value):
    return re.sub(r"\s+", " ", str(value or "")).strip().casefold()


def read_manifest(path):
    entries = []
    with path.open(encoding="utf-8") as manifest:
        for line_number, line in enumerate(manifest, 1):
            if not line.strip():
                continue
            try:
                record = json.loads(line)
            except json.JSONDecodeError as exc:
                raise ValueError(f"Invalid JSON on manifest line {line_number}: {exc.msg}") from exc
            if not isinstance(record, dict) or not isinstance(record.get("file"), str):
                raise ValueError(f"Manifest line {line_number} must contain a string 'file'")
            if not isinstance(record.get("rows"), list):
                raise ValueError(f"Manifest line {line_number} must contain a 'rows' array")
            for row in record["rows"]:
                if not isinstance(row, dict) or not all(key in row for key in ("testName", "value", "unit", "referenceRange")):
                    raise ValueError(f"Every row on manifest line {line_number} needs testName, value, unit, and referenceRange")
            entries.append(record)
    if not entries:
        raise ValueError("The benchmark manifest contains no report records")
    return entries


def compare_engine(entries, manifest_path, engine):
    correct = Counter()
    denominators = Counter()
    true_rows = predicted_rows = name_matches = 0
    latencies = []

    for record in entries:
        report_path = (manifest_path.parent / record["file"]).resolve()
        data = report_path.read_bytes()
        is_pdf = report_path.suffix.lower() == ".pdf" or data[:4] == b"%PDF"
        if not is_pdf:
            app._check_image_size(data)

        started = time.perf_counter()
        _pages, _source, _total, report = app._scan_with_engine(
            data, is_pdf, record.get("sex"), engine
        )
        latencies.append(time.perf_counter() - started)
        expected = record["rows"]
        predicted = report["rows"]
        true_rows += len(expected)
        predicted_rows += len(predicted)
        name_matches += sum(
            (Counter(normalize(row["testName"]) for row in expected)
             & Counter(normalize(row.get("testName")) for row in predicted)).values()
        )
        denominators["testName"] += max(len(expected), len(predicted))

        predictions_by_name = defaultdict(list)
        for row in predicted:
            predictions_by_name[normalize(row.get("testName"))].append(row)
        for truth in expected:
            candidates = predictions_by_name[normalize(truth["testName"])]
            prediction = candidates.pop(0) if candidates else None
            for truth_field, prediction_field in FIELDS.items():
                denominators[truth_field] += 1
                if prediction is not None and normalize(truth.get(truth_field)) == normalize(prediction.get(prediction_field)):
                    correct[truth_field] += 1
        for field in FIELDS:
            denominators[field] += max(0, len(predicted) - len(expected))

    return {
        "engine": engine,
        "reports": len(entries),
        "groundTruthRows": true_rows,
        "predictedRows": predicted_rows,
        "rowRecall": round(name_matches / true_rows, 4) if true_rows else None,
        "fieldExactMatch": {
            field: round(correct[field] / denominators[field], 4) if denominators[field] else None
            for field in FIELDS
        },
        "latencySeconds": {
            "mean": round(statistics.mean(latencies), 3),
            "median": round(statistics.median(latencies), 3),
            "total": round(sum(latencies), 3),
        },
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", required=True, type=Path, help="Local JSONL manifest; report paths are relative to it")
    args = parser.parse_args()
    try:
        entries = read_manifest(args.manifest.resolve())
        results = [
            compare_engine(entries, args.manifest.resolve(), "paddle"),
            compare_engine(entries, args.manifest.resolve(), "vision"),
        ]
    except (OSError, ValueError) as exc:
        parser.error(str(exc))
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
