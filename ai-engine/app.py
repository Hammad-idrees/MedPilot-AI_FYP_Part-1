"""MedPilot AI engine.

Serves the locally trained risk models (POST /predict/risk). The diagnosis LLM and the X-ray model
run elsewhere; `/predict` below is only a stand-in that satisfies the contract the backend expects
so the stack can boot without them (see README.md).
"""
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from risk_engine.predict import RiskEngine


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.engine = RiskEngine()
    yield


app = FastAPI(title="MedPilot AI Engine", lifespan=lifespan)


class RiskRequest(BaseModel):
    features: dict[str, Any] = Field(default_factory=dict, max_length=64)


@app.get("/health")
def health() -> dict:
    engine: RiskEngine = app.state.engine
    return {
        "status": "ok" if engine.models and not engine.missing_models else "degraded",
        "missingModels": engine.missing_models,
        "service": "medpilot-ai-engine",
        "riskModels": sorted(engine.models),
        "riskModelVersion": engine.version,
    }


@app.get("/risk/cards")
def model_cards() -> dict:
    return app.state.engine.cards()


@app.post("/predict/risk")
def predict_risk(request: RiskRequest) -> dict:
    engine: RiskEngine = app.state.engine
    if not engine.models:
        raise HTTPException(status_code=503, detail="No risk models are loaded. Run training/train.py first.")
    try:
        return engine.assess(request.features)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@app.post("/predict")
def predict_stub(payload: dict) -> dict:
    return {
        "differentials": [],
        "explanation": "Diagnosis model is not part of this service; this is a stand-in response.",
    }
