import logging
import os
import threading
from contextlib import asynccontextmanager
from typing import List, Optional

import cv2
import numpy as np
import pymupdf
from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from auth import require_service_key
from lab_parser import evaluate_row, parse_report
from test_catalog import canonical_name, match_test

logger = logging.getLogger("uvicorn.error")

MAX_FILE_BYTES = 15 * 1024 * 1024
MAX_PDF_PAGES = int(os.getenv("OCR_MAX_PDF_PAGES", "5"))
PDF_RENDER_DPI = int(os.getenv("OCR_PDF_DPI", "220"))
# Detection resolution. Measured on a 1414x2000 CBC scan (CPU, PaddlePaddle 2.6): 1024 reads all 13 results in 6-11 s and needs about 4 GB;
# 1280 read the same rows in 7-11 s but needed 5.6 GB; 1600 needed more than 6 GB and was killed on a 7.5 GB machine. Raise it only for
# very small print, and give the container the memory (OCR_MEM_LIMIT).
DET_LIMIT_SIDE = int(os.getenv("OCR_DET_LIMIT_SIDE", "1024"))

_ocr = None
_ocr_lock = threading.Lock()


def get_ocr():
    global _ocr
    if _ocr is None:
        from paddleocr import PaddleOCR

        _ocr = PaddleOCR(
            use_angle_cls=True,
            lang="en",
            show_log=False,
            det_limit_side_len=DET_LIMIT_SIDE,
            det_limit_type="max",
        )
        logger.info("PaddleOCR engine loaded")
    return _ocr


@asynccontextmanager
async def lifespan(_app):
    # Load (and on first run, download) models at startup instead of on the first upload.
    get_ocr()
    if not os.environ.get("OCR_API_KEY"):
        logger.warning("OCR_API_KEY is not set: /extract and /evaluate are open. Set it before exposing this service beyond localhost.")
    yield


app = FastAPI(title="MedPilot OCR Service", version="1.0.0", lifespan=lifespan)


def _normalize_sex(sex):
    s = (sex or "").strip().upper()
    return s if s in ("MALE", "FEMALE") else None


def _prepare_image(img):
    h, w = img.shape[:2]
    longest = max(h, w)
    if longest < 1200:
        scale = min(3.0, 1600 / longest)
        img = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    elif longest > 3500:
        scale = 3500 / longest
        img = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    return img


def _ocr_image(img):
    img = _prepare_image(img)
    with _ocr_lock:
        result = get_ocr().ocr(img, cls=True)
    words = []
    for box, (text, score) in (result[0] if result and result[0] else []):
        words.append({"text": text, "conf": float(score), "box": [[float(x), float(y)] for x, y in box]})
    return words


def _pdf_pages_words(data):
    """Digital PDFs: use the embedded text layer (exact, conf 1.0). Scanned pages: render and OCR."""
    try:
        doc = pymupdf.open(stream=data, filetype="pdf")
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not open PDF: {exc}") from exc

    pages, sources = [], set()
    with doc:
        for page in list(doc)[:MAX_PDF_PAGES]:
            text_words = page.get_text("words")
            alnum = sum(1 for w in text_words if any(c.isalnum() for c in w[4]))
            if alnum >= 10:
                pages.append([
                    {"text": w[4], "conf": 1.0, "box": [[w[0], w[1]], [w[2], w[1]], [w[2], w[3]], [w[0], w[3]]]}
                    for w in text_words
                ])
                sources.add("pdf-text")
            else:
                pix = page.get_pixmap(dpi=PDF_RENDER_DPI)
                arr = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)
                img = cv2.cvtColor(arr, cv2.COLOR_RGBA2BGR if pix.n == 4 else cv2.COLOR_RGB2BGR)
                pages.append(_ocr_image(img))
                sources.add("ocr")
    return pages, ("mixed" if len(sources) > 1 else next(iter(sources), "ocr"))


@app.get("/health")
def health():
    return {"status": "ok", "engine": "paddleocr", "engineLoaded": _ocr is not None}


@app.post("/extract", dependencies=[Depends(require_service_key)])
async def extract(file: UploadFile = File(...), sex: Optional[str] = Form(None)):
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(data) > MAX_FILE_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds 15 MB")

    is_pdf = (file.content_type == "application/pdf") or (file.filename or "").lower().endswith(".pdf") or data[:4] == b"%PDF"
    if is_pdf:
        pages, source = _pdf_pages_words(data)
    else:
        img = cv2.imdecode(np.frombuffer(data, dtype=np.uint8), cv2.IMREAD_COLOR)
        if img is None:
            raise HTTPException(status_code=400, detail="Unsupported or corrupted image. Upload a JPG, PNG, WEBP or PDF.")
        pages, source = [_ocr_image(img)], "ocr"

    report = parse_report(pages, _normalize_sex(sex))
    logger.info("extract: %s pages=%d rows=%d confidence=%.1f source=%s",
                file.filename, len(pages), len(report["rows"]), report["confidence"], source)
    return {**report, "pages": len(pages), "source": source}


class EvaluateRow(BaseModel):
    testName: str
    value: str = ""
    unit: Optional[str] = ""
    referenceRange: Optional[str] = ""
    labFlag: Optional[str] = None
    confidence: Optional[float] = None


class EvaluateRequest(BaseModel):
    rows: List[EvaluateRow]
    sex: Optional[str] = None


@app.post("/evaluate", dependencies=[Depends(require_service_key)])
def evaluate(req: EvaluateRequest):
    """Re-derive codes, ranges and flags for reviewer-edited rows (single source of truth for flagging)."""
    sex = _normalize_sex(req.sex)
    out = []
    for r in req.rows:
        row = r.model_dump()
        code = match_test(row["testName"])
        row["testCode"] = code
        if code:
            row["testName"] = canonical_name(code)
        out.append(evaluate_row(row, sex))
    return {"rows": out}
