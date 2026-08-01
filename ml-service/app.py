from __future__ import annotations

import os
from pathlib import Path
from typing import Any, Literal

import httpx
import joblib
import numpy as np
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

APP_VERSION = "factoryiq-joblib-interface-1.0.0"
MODEL_DIR = Path(os.getenv("MODEL_DIR", "./models"))
ALLOW_FALLBACK = os.getenv("ALLOW_DEMO_FALLBACK", "false").lower() == "true"
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.getenv("SUPABASE_PUBLISHABLE_KEY", "")

MODEL_FILES = {
    "maintenance": os.getenv("MAINTENANCE_MODEL", "maintenance_classifier.joblib"),
    "rul": os.getenv("RUL_MODEL", "rul_regressor.joblib"),
    "quality": os.getenv("QUALITY_MODEL", "quality_classifier.joblib"),
    "energy": os.getenv("ENERGY_MODEL", "energy_regressor.joblib"),
    "production": os.getenv("PRODUCTION_MODEL", "production_classifier.joblib"),
}

app = FastAPI(title="FactoryIQ Joblib API", version=APP_VERSION)
models: dict[str, Any] = {}


class PredictRequest(BaseModel):
    type: Literal["maintenance", "quality", "energy", "production", "model_lab"]
    temperature: float = Field(default=60, ge=0, le=180)
    vibration: float = Field(default=1, ge=0, le=30)
    speed: float = Field(default=1200, ge=0, le=10000)
    runtime_min: float = Field(default=0, ge=0, le=1_000_000)
    idle_min: float = Field(default=0, ge=0, le=100_000)
    workers: int = Field(default=15, ge=1, le=500)
    available_machines: int = Field(default=5, ge=1, le=100)
    target_units: int = Field(default=400, ge=1, le=100_000)
    downtime_min: float = Field(default=30, ge=0, le=1440)
    material_grade: str = "A"
    shift: str = "A"
    tariff_inr: float = Field(default=8.4, ge=0)


def load_models() -> None:
    for name, filename in MODEL_FILES.items():
        path = MODEL_DIR / filename
        if path.exists():
            models[name] = joblib.load(path)


@app.on_event("startup")
def startup() -> None:
    load_models()


async def verify_user(authorization: str | None) -> dict[str, Any]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing authentication token")
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise HTTPException(status_code=503, detail="Supabase authentication is not configured")
    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.get(
            f"{SUPABASE_URL}/auth/v1/user",
            headers={"apikey": SUPABASE_KEY, "Authorization": authorization},
        )
    if response.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    user = response.json()
    role = user.get("app_metadata", {}).get("role")
    if role not in {"admin", "employee"}:
        raise HTTPException(status_code=403, detail="FactoryIQ access is not assigned")
    return user


def features(body: PredictRequest) -> np.ndarray:
    return np.array([[body.temperature, body.vibration, body.speed, body.runtime_min, body.idle_min]], dtype=float)


def missing(name: str) -> None:
    if name not in models and not ALLOW_FALLBACK:
        raise HTTPException(status_code=503, detail=f"Required trained model '{name}' is not installed")


def maintenance(body: PredictRequest) -> dict[str, Any]:
    missing("maintenance")
    x = features(body)
    if "maintenance" in models:
        model = models["maintenance"]
        probability = float(model.predict_proba(x)[0, 1]) if hasattr(model, "predict_proba") else float(model.predict(x)[0])
    else:
        probability = min(0.99, max(0.01, 0.08 + max(0, body.temperature - 72) * 0.012 + max(0, body.vibration - 2.5) * 0.10 + body.runtime_min / 9000))
    risk = round(probability * 100, 1)
    if "rul" in models:
        rul = max(1, int(round(float(models["rul"].predict(x)[0]))))
    else:
        rul = max(1, int(round(90 - risk * 0.72 - body.runtime_min / 1000)))
    level = "critical" if risk >= 70 else "high" if risk >= 45 else "moderate" if risk >= 25 else "low"
    return {
        "probability": round(probability, 4),
        "risk_score": risk,
        "risk_level": level,
        "predicted_rul_days": rul,
        "recommendation": "Stop after the current safe cycle and inspect within 24 hours." if risk >= 70 else "Plan preventive maintenance and continue enhanced monitoring.",
    }


def quality(body: PredictRequest) -> dict[str, Any]:
    missing("quality")
    x = features(body)
    if "quality" in models:
        model = models["quality"]
        probability = float(model.predict_proba(x)[0, 1]) if hasattr(model, "predict_proba") else float(model.predict(x)[0])
    else:
        probability = min(0.98, 0.05 + max(0, body.temperature - 82) * 0.015 + max(0, body.vibration - 4.5) * 0.08 + (0.12 if body.material_grade == "C" else 0))
    risk = round(probability * 100, 1)
    return {"defect_risk": risk, "classification": "reject_or_inspect" if risk >= 65 else "manual_inspection" if risk >= 35 else "likely_pass"}


def energy(body: PredictRequest) -> dict[str, Any]:
    missing("energy")
    x = features(body)
    forecast = float(models["energy"].predict(x)[0]) if "energy" in models else 7 + body.temperature * 0.015 + body.vibration * 0.01 + body.speed * 0.0045 + body.runtime_min * 0.045 + body.idle_min * 0.016
    return {"forecast_kwh": round(max(0, forecast), 2), "estimated_cost_inr": round(max(0, forecast) * body.tariff_inr, 2)}


def production(body: PredictRequest) -> dict[str, Any]:
    missing("production")
    x = np.array([[body.workers, body.available_machines, body.target_units, body.downtime_min]], dtype=float)
    if "production" in models:
        model = models["production"]
        efficient = float(model.predict_proba(x)[0, 1]) if hasattr(model, "predict_proba") else float(model.predict(x)[0])
    else:
        capacity = body.workers * 15.5 + body.available_machines * 41 - body.downtime_min * 1.4
        efficient = min(0.99, max(0.01, capacity / body.target_units))
    capacity = round(body.workers * 15.5 + body.available_machines * 41 - body.downtime_min * 1.4)
    return {"capacity_units": capacity, "efficient_probability": round(efficient, 4), "bottleneck_risk": round((1 - efficient) * 100, 1), "classification": "efficient" if efficient >= 0.5 else "at_risk"}


@app.get("/api/predict")
def metadata() -> dict[str, Any]:
    return {"ok": True, "service": "FactoryIQ Joblib API", "model_version": APP_VERSION, "loaded_models": sorted(models), "demo_fallback": ALLOW_FALLBACK}


@app.post("/api/predict")
async def predict(body: PredictRequest, authorization: str | None = Header(default=None)) -> dict[str, Any]:
    user = await verify_user(authorization)
    handlers = {"maintenance": maintenance, "quality": quality, "energy": energy, "production": production}
    if body.type == "model_lab":
        return {"ok": True, "type": body.type, "model_version": APP_VERSION, "user_role": user["app_metadata"]["role"], "result": {"loaded_models": sorted(models)}}
    result = handlers[body.type](body)
    return {"ok": True, "type": body.type, "model_source": "joblib" if body.type in models else "demo_fallback", "model_version": APP_VERSION, "user_role": user["app_metadata"]["role"], "result": result}
