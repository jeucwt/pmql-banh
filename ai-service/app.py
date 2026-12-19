"""Forecast API. Run: uvicorn app:app --port 8000"""
import os
from pathlib import Path

import joblib
from fastapi import FastAPI, HTTPException, Query

from features import HORIZON, forecast

MODEL_PATH = Path(os.getenv("MODEL_PATH", Path(__file__).parent / "model" / "model.joblib"))

app = FastAPI(title="Bakery demand forecast")
_bundle = None


def bundle():
    global _bundle
    if _bundle is None:
        if not MODEL_PATH.exists():
            raise HTTPException(503, "Chưa có model. Hãy chạy train.py trước.")
        _bundle = joblib.load(MODEL_PATH)
    return _bundle


@app.get("/health")
def health():
    b = bundle()
    return {
        "status": "ok",
        "articles": b["articles"],
        "history_end": str(b["history"].date.max().date()),
        "wape_model": b["metrics"]["wape_model"],
        "wape_baseline": b["metrics"]["wape_baseline"],
        "method": "baseline_4w" if b.get("use_baseline") else "lightgbm",
    }


@app.get("/forecast")
def get_forecast(days: int = Query(7, ge=1, le=HORIZON)):
    b = bundle()
    use_baseline = b.get("use_baseline", False)
    f = forecast(b["model"], b["history"], b["articles"], days, use_baseline)
    totals = f.groupby("article")["qty"].sum().round(1)
    return {
        "start": f.date.min(),
        "end": f.date.max(),
        "days": days,
        "method": "baseline_4w" if use_baseline else "lightgbm",
        "daily": f.to_dict(orient="records"),
        "totals": [{"article": a, "qty": float(q)} for a, q in totals.items()],
    }
