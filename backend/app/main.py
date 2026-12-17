from collections import OrderedDict
from contextlib import asynccontextmanager
import logging

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn

from app.config import (
    CORS_ORIGINS,
    CORS_ORIGIN_REGEX,
    ENVIRONMENT,
    LOG_LEVEL,
    PORT,
    PREDICTION_CACHE_MAX_SIZE,
    RISK_HISTORY_PATH,
    TEST_START_STR,
)
from app.data_loader import load_data
from app.db import (
    check_db_health,
    close_db,
    get_db,
    get_db_status_summary,
    init_db,
    persist_predictions_and_alerts,
    record_simulation_event,
    sync_machines,
)
from app.features_fast import COMPONENTS, FeatureStore, timestamp_to_ns
from app.model_loader import load_models
from app.routes.records import router as records_router

logging.basicConfig(
    level=getattr(logging, LOG_LEVEL, logging.INFO),
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("predictive_maintenance.api")

# Replace with the exact TEST_START printed by your Colab notebook
TEST_START = pd.Timestamp(TEST_START_STR)

HISTORY = RISK_HISTORY_PATH
S: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Predictive Maintenance API (env=%s)", ENVIRONMENT)
    data = load_data()
    models, cal, cfg = load_models()

    data["failures"]["datetime"] = pd.to_datetime(
        data["failures"]["datetime"]
    )
    machines_df = data["machines"].copy()
    failures_df = data["failures"].copy()
    store = FeatureStore(data, cfg)

    # Free bulky event DataFrames once FeatureStore arrays are indexed in memory
    data.clear()

    S.update(
        data={"machines": machines_df},
        models=models,
        cal=cal,
        cfg=cfg,
        store=store,
        cache=OrderedDict(),
        persisted_timestamps=OrderedDict(),
    )

    S["failures"] = failures_df
    S["history"] = None

    if HISTORY.exists():
        h = pd.read_csv(HISTORY, parse_dates=["datetime"])
        S["history"] = h.sort_values(["machineID", "datetime"])
        logger.info("Loaded risk history from %s (%d rows)", HISTORY, len(h))
    else:
        logger.warning("Risk history file not found at %s", HISTORY)

    if init_db():
        synced = sync_machines(machines_df.to_dict("records"))
        logger.info("Synced machine catalog to MongoDB (writes=%d)", synced)

    yield

    close_db()
    S.clear()
    logger.info("Predictive Maintenance API shutdown complete.")


app = FastAPI(
    title="Predictive Maintenance API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_origin_regex=CORS_ORIGIN_REGEX,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(records_router)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )


def _require_ready() -> None:
    if "store" not in S or "models" not in S or "cfg" not in S or "cal" not in S:
        raise HTTPException(status_code=503, detail="Model service is not initialized yet.")


def risk_level(raw, alert):
    return np.where(
        alert,
        "High",
        np.where(raw >= 0.02, "Medium", "Low"),
    )


def score(as_of=None):
    _require_ready()
    store = S["store"]
    models = S["models"]
    cal = S["cal"]
    cfg = S["cfg"]

    T = store.last_time if as_of is None else timestamp_to_ns(as_of)

    cache: OrderedDict = S["cache"]
    if T in cache:
        cache.move_to_end(T)
        return cache[T]

    X = store.matrix(None if as_of is None else pd.Timestamp(T, unit="ns"))

    feats = cfg["features"]

    raw = models["any"].predict(X[feats])
    risk = np.clip(cal.predict(raw), 0, 1)
    alert = risk >= cfg["threshold"]

    df = pd.DataFrame(
        {
            "machineID": X.index,
            "raw_risk": raw,
            "risk": risk,
            "alert": alert,
        }
    )

    for c in COMPONENTS:
        df[f"p_{c}"] = models[c].predict(X[feats])

    df["risk_percent"] = (df["risk"] * 100).round(2)
    df["risk_level"] = risk_level(raw, alert)

    df = df.merge(
        S["data"]["machines"],
        on="machineID",
        how="left",
    )

    cache[T] = df
    while len(cache) > PREDICTION_CACHE_MAX_SIZE:
        cache.popitem(last=False)

    return df


def records(df: pd.DataFrame) -> list[dict]:
    rows = df.to_dict("records")
    return [
        {k: (None if pd.isna(v) else v) for k, v in row.items()}
        for row in rows
    ]


def _persist_batch_if_needed(
    as_of_str: str,
    df: pd.DataFrame,
    pred_records: list[dict],
    record_snapshot: bool = False,
) -> None:
    if get_db() is None:
        return

    persisted: OrderedDict = S["persisted_timestamps"]
    if as_of_str not in persisted:
        persist_predictions_and_alerts(
            as_of=as_of_str,
            threshold=float(S["cfg"]["threshold"]),
            prediction_records=pred_records,
        )
        persisted[as_of_str] = True
        while len(persisted) > 256:
            persisted.popitem(last=False)

    if record_snapshot and pred_records:
        record_simulation_event(
            as_of=as_of_str,
            alerts_count=int(df["alert"].sum()),
            total_machines=len(pred_records),
            max_risk_percent=float(df["risk_percent"].max()),
            mode="snapshot",
        )


@app.get("/")
def root():
    _require_ready()
    return {
        "name": "Predictive Maintenance API",
        "horizon_hours": S["cfg"]["horizon_h"],
    }


@app.get("/health")
def health():
    models_loaded = (
        isinstance(S.get("models"), dict)
        and len(S["models"]) == 5
        and S.get("cal") is not None
        and S.get("cfg") is not None
    )
    datasets_loaded = bool(S.get("data")) and S.get("store") is not None
    history_loaded = S.get("history") is not None
    healthy = models_loaded and datasets_loaded
    db_status = get_db_status_summary()

    payload = {
        "status": "healthy" if healthy else "unhealthy",
        "models_loaded": models_loaded,
        "datasets_loaded": datasets_loaded,
        "history_loaded": history_loaded,
        "database_connected": db_status == "connected",
        "database_status": db_status,
        "environment": ENVIRONMENT,
    }
    if not healthy:
        return JSONResponse(status_code=503, content=payload)
    return payload


@app.get("/health/db")
def health_db():
    result = check_db_health()
    status_code = 200 if result.get("connected") else 503
    return JSONResponse(status_code=status_code, content=result)


@app.get("/api/v1/predictions")
def predictions(
    as_of: str | None = Query(
        None,
        description="ISO time, e.g. 2015-12-02T06:00:00",
    )
):
    try:
        df = score(as_of)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            400,
            f"Cannot score as_of={as_of}: {e}",
        ) from e

    t = S["store"].last_time if as_of is None else timestamp_to_ns(as_of)
    as_of_str = str(pd.Timestamp(t, unit="ns"))
    pred_records = records(df)

    _persist_batch_if_needed(
        as_of_str=as_of_str,
        df=df,
        pred_records=pred_records,
        record_snapshot=as_of is not None,
    )

    return {
        "as_of": as_of_str,
        "alerts": int(df.alert.sum()),
        "threshold": S["cfg"]["threshold"],
        "predictions": pred_records,
    }


@app.get("/api/v1/machines")
def machines(as_of: str | None = None):
    try:
        df = score(as_of)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            400,
            f"Cannot score as_of={as_of}: {e}",
        ) from e

    t = S["store"].last_time if as_of is None else timestamp_to_ns(as_of)
    as_of_str = str(pd.Timestamp(t, unit="ns"))
    pred_records = records(df)

    _persist_batch_if_needed(
        as_of_str=as_of_str,
        df=df,
        pred_records=pred_records,
        record_snapshot=False,
    )

    return {"machines": pred_records}


@app.get("/api/v1/predictions/{machine_id}")
def one(machine_id: int, as_of: str | None = None):
    try:
        df = score(as_of)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            400,
            f"Cannot score as_of={as_of}: {e}",
        ) from e

    row = df[df.machineID == machine_id]
    if row.empty:
        raise HTTPException(404, "Unknown machine")

    t = S["store"].last_time if as_of is None else timestamp_to_ns(as_of)
    as_of_str = str(pd.Timestamp(t, unit="ns"))
    pred_records = records(df)
    _persist_batch_if_needed(
        as_of_str=as_of_str,
        df=df,
        pred_records=pred_records,
        record_snapshot=False,
    )

    return records(row)[0]


@app.get("/api/v1/machines/{machine_id}/timeline")
def timeline(
    machine_id: int,
    start: str | None = None,
    end: str | None = None,
):
    _require_ready()
    h = S["history"]

    if h is None:
        raise HTTPException(
            404,
            "risk_history.csv not found in data directory",
        )

    g = h[h.machineID == machine_id].copy()

    try:
        if start:
            g = g[g.datetime >= pd.Timestamp(start)]
        if end:
            g = g[g.datetime <= pd.Timestamp(end)]
    except Exception as e:
        raise HTTPException(400, f"Invalid date range parameter: {e}") from e

    f = S["failures"]
    f = f[f.machineID == machine_id]

    if len(g):
        f = f[
            (f.datetime >= g.datetime.min())
            & (f.datetime <= g.datetime.max())
        ]

    g = g[["datetime", "raw_risk", "risk", "alert"]].copy()
    g["datetime"] = g["datetime"].dt.strftime("%Y-%m-%dT%H:%M:%S")

    return {
        "points": g.to_dict("records"),
        "failures": [
            {
                "datetime": r.datetime.strftime("%Y-%m-%dT%H:%M:%S"),
                "component": r.failure,
            }
            for r in f.itertuples()
        ],
    }


@app.get("/api/v1/demo-times")
def demo_times():
    _require_ready()
    f = S["failures"]
    f = f[f.datetime >= TEST_START]

    times = (
        f["datetime"] - pd.Timedelta(hours=24)
    ).drop_duplicates().sort_values()

    return {
        "times": [
            x.strftime("%Y-%m-%dT%H:%M:%S")
            for x in times.head(40)
        ]
    }


if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=PORT)
