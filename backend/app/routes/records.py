from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from app.db import (
    fetch_alerts,
    fetch_machines,
    fetch_predictions,
    fetch_simulation_history,
    record_simulation_event,
)

router = APIRouter(prefix="/api/v1/records", tags=["Database Records"])


class SimulationRecordRequest(BaseModel):
    as_of: str = Field(..., min_length=1, description="Timestamp evaluated in simulation")
    alerts_count: int = Field(0, ge=0)
    total_machines: int = Field(100, ge=0)
    max_risk_percent: float = Field(0.0, ge=0.0, le=100.0)
    mode: str = Field("replay", min_length=1, max_length=32)
    step_index: int | None = Field(None, ge=0)
    playback_speed_ms: int | None = Field(None, ge=100)


@router.get("/machines")
def list_stored_machines(limit: int = Query(200, ge=1, le=500)):
    try:
        items = fetch_machines(limit=limit)
        return {"count": len(items), "machines": items}
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Database query failed: {type(exc).__name__}") from exc


@router.get("/predictions")
def list_stored_predictions(
    machine_id: int | None = Query(None, ge=1),
    as_of: str | None = None,
    limit: int = Query(100, ge=1, le=500),
):
    try:
        items = fetch_predictions(machine_id=machine_id, as_of=as_of, limit=limit)
        return {"count": len(items), "predictions": items}
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Database query failed: {type(exc).__name__}") from exc


@router.get("/alerts")
def list_stored_alerts(
    machine_id: int | None = Query(None, ge=1),
    as_of: str | None = None,
    limit: int = Query(100, ge=1, le=500),
):
    try:
        items = fetch_alerts(machine_id=machine_id, as_of=as_of, limit=limit)
        return {"count": len(items), "alerts": items}
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Database query failed: {type(exc).__name__}") from exc


@router.get("/simulation")
def list_simulation_history(limit: int = Query(50, ge=1, le=200)):
    try:
        items = fetch_simulation_history(limit=limit)
        return {"count": len(items), "simulations": items}
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Database query failed: {type(exc).__name__}") from exc


@router.post("/simulation")
def create_simulation_record(payload: SimulationRecordRequest):
    doc = record_simulation_event(
        as_of=payload.as_of,
        alerts_count=payload.alerts_count,
        total_machines=payload.total_machines,
        max_risk_percent=payload.max_risk_percent,
        mode=payload.mode,
        step_index=payload.step_index,
        playback_speed_ms=payload.playback_speed_ms,
    )
    if doc is None:
        raise HTTPException(status_code=503, detail="MongoDB is unavailable or unconfigured.")
    return {"recorded": True, "record": doc}
