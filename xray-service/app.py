"""MedPilot chest X-ray screening service (Module 6: highlight suspected abnormalities).

POST /heatmap takes one image and returns the model's score for each finding plus a Grad-CAM overlay for one of them.
It is an aid next to the written findings from the external MedGemma service, never a diagnosis.
"""
import logging
import os
import time
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile

from auth import require_service_key
from heatmap import DISCLAIMER, ImageRejected, load_image, screen, to_data_url

logger = logging.getLogger("medpilot.xray")

MAX_UPLOAD_BYTES = int(os.getenv("XRAY_MAX_UPLOAD_BYTES", str(15 * 1024 * 1024)))
TOP_SCORES = 6


@asynccontextmanager
async def lifespan(app: FastAPI):
    # A test can put a stand-in model on app.state before the app starts; otherwise the real network is loaded.
    if getattr(app.state, "model", None) is None:
        from xray_model import XrayModel

        app.state.model = XrayModel()
    if not os.environ.get("XRAY_API_KEY"):
        logger.warning("XRAY_API_KEY is not set: the image endpoint is open. Set it before exposing this service beyond localhost.")
    yield


app = FastAPI(title="MedPilot X-ray screening", lifespan=lifespan)


@app.get("/health")
def health() -> dict:
    model = getattr(app.state, "model", None)
    return {"status": "ok" if model else "loading", "service": "medpilot-xray", "model": getattr(model, "name", None)}


async def read_upload(file: UploadFile) -> bytes:
    """Reads the upload in chunks and stops at the limit, so an oversized file is never held in memory."""
    chunks, total = [], 0
    while chunk := await file.read(1024 * 1024):
        total += len(chunk)
        if total > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=413, detail=f"The image is larger than {MAX_UPLOAD_BYTES // (1024 * 1024)} MB")
        chunks.append(chunk)
    if total == 0:
        raise HTTPException(status_code=400, detail="The file is empty")
    return b"".join(chunks)


@app.post("/heatmap", dependencies=[Depends(require_service_key)])
async def heatmap(file: UploadFile = File(...), finding: Optional[str] = Form(default=None)) -> dict:
    started = time.perf_counter()
    model = app.state.model
    data = await read_upload(file)
    try:
        image = load_image(data)
        result = screen(image, model.pathologies, model.forward, model.cam_for, requested=finding)
    except ImageRejected as error:
        raise HTTPException(status_code=422, detail=str(error)) from error

    ranked = sorted(result.scores.items(), key=lambda item: item[1], reverse=True)
    return {
        "success": True,
        "pathology_scores": result.scores,
        "top_findings": [{"finding": name, "score": score} for name, score in ranked[:TOP_SCORES]],
        "target": result.target,
        "heatmap_blank": result.blank,
        "heatmap": to_data_url(result.heatmap_png),
        "model": model.name,
        "disclaimer": DISCLAIMER,
        "elapsedMs": round((time.perf_counter() - started) * 1000),
    }
