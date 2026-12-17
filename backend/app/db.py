from __future__ import annotations

import logging
import time
from datetime import datetime, timezone
from typing import Any

import certifi
from bson import ObjectId
from pymongo import ASCENDING, DESCENDING, MongoClient, UpdateOne
from pymongo.database import Database
from pymongo.errors import PyMongoError

from app.config import DATABASE_NAME, MONGODB_URI

logger = logging.getLogger(__name__)

COLLECTION_MACHINES = "machines"
COLLECTION_PREDICTIONS = "predictions"
COLLECTION_ALERTS = "alerts"
COLLECTION_SIMULATION_HISTORY = "simulation_history"
ALL_COLLECTIONS = [
    COLLECTION_MACHINES,
    COLLECTION_PREDICTIONS,
    COLLECTION_ALERTS,
    COLLECTION_SIMULATION_HISTORY,
]

_client: MongoClient | None = None
_db: Database | None = None
_last_connect_attempt: float = 0.0
_RECONNECT_COOLDOWN_SEC = 15.0


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def serialize_value(val: Any) -> Any:
    """Recursively convert MongoDB ObjectId and datetime values for JSON responses."""
    if isinstance(val, ObjectId):
        return str(val)
    if isinstance(val, datetime):
        if val.tzinfo is None:
            return val.replace(tzinfo=timezone.utc).isoformat()
        return val.isoformat()
    if isinstance(val, dict):
        return {k: serialize_value(v) for k, v in val.items()}
    if isinstance(val, list):
        return [serialize_value(item) for item in val]
    return val


def serialize_doc(doc: dict[str, Any] | None) -> dict[str, Any] | None:
    if doc is None:
        return None
    return serialize_value(doc)


def serialize_docs(docs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [serialize_value(doc) for doc in docs]


def _client_kwargs(uri: str) -> dict[str, Any]:
    kwargs: dict[str, Any] = {
        "serverSelectionTimeoutMS": 5000,
        "connectTimeoutMS": 5000,
        "socketTimeoutMS": 10000,
        "retryWrites": True,
        "appname": "predictive-maintenance-api",
    }
    lowered = uri.lower()
    if lowered.startswith("mongodb+srv://") or "tls=true" in lowered or "ssl=true" in lowered:
        kwargs["tlsCAFile"] = certifi.where()
    return kwargs


def _ensure_indexes(db: Database) -> None:
    db[COLLECTION_MACHINES].create_index(
        [("machineID", ASCENDING)],
        unique=True,
        name="uniq_machine_id",
    )
    db[COLLECTION_PREDICTIONS].create_index(
        [("as_of", ASCENDING), ("machineID", ASCENDING)],
        unique=True,
        name="uniq_prediction_as_of_machine",
    )
    db[COLLECTION_PREDICTIONS].create_index(
        [("created_at", DESCENDING)],
        name="idx_predictions_created_at",
    )
    db[COLLECTION_ALERTS].create_index(
        [("as_of", ASCENDING), ("machineID", ASCENDING)],
        unique=True,
        name="uniq_alert_as_of_machine",
    )
    db[COLLECTION_ALERTS].create_index(
        [("created_at", DESCENDING)],
        name="idx_alerts_created_at",
    )
    db[COLLECTION_SIMULATION_HISTORY].create_index(
        [("as_of", ASCENDING), ("mode", ASCENDING)],
        unique=True,
        name="uniq_simulation_as_of_mode",
    )
    db[COLLECTION_SIMULATION_HISTORY].create_index(
        [("recorded_at", DESCENDING)],
        name="idx_simulation_recorded_at",
    )


def init_db(force: bool = False) -> bool:
    """Initialize the shared MongoClient and verify connectivity via ping."""
    global _client, _db, _last_connect_attempt

    if not MONGODB_URI:
        logger.warning("MONGODB_URI is not set; MongoDB persistence is disabled.")
        return False

    now = time.monotonic()
    if not force and _client is not None and _db is not None:
        return True
    if not force and (now - _last_connect_attempt) < _RECONNECT_COOLDOWN_SEC:
        return False

    _last_connect_attempt = now

    try:
        if _client is None:
            _client = MongoClient(MONGODB_URI, **_client_kwargs(MONGODB_URI))
        _client.admin.command("ping")
        _db = _client[DATABASE_NAME]
        _ensure_indexes(_db)
        logger.info("Connected to MongoDB database '%s'.", DATABASE_NAME)
        return True
    except PyMongoError as exc:
        logger.error("MongoDB initialization failed (%s).", type(exc).__name__)
        if _client is not None:
            try:
                _client.close()
            except Exception:
                pass
        _client = None
        _db = None
        return False
    except Exception as exc:
        logger.error("Unexpected MongoDB initialization error (%s).", type(exc).__name__)
        if _client is not None:
            try:
                _client.close()
            except Exception:
                pass
        _client = None
        _db = None
        return False


def get_db() -> Database | None:
    """Return shared Database instance, lazily initializing if configured."""
    if _db is not None:
        return _db
    if MONGODB_URI and init_db():
        return _db
    return None


def close_db() -> None:
    """Close shared MongoClient cleanly on application shutdown."""
    global _client, _db
    if _client is not None:
        try:
            _client.close()
            logger.info("Closed shared MongoDB client.")
        except Exception as exc:
            logger.warning("Error closing MongoDB client (%s).", type(exc).__name__)
    _client = None
    _db = None


def get_db_status_summary() -> str:
    """Fast non-blocking status string for /health without adding latency."""
    if not MONGODB_URI:
        return "unconfigured"
    if _db is not None and _client is not None:
        return "connected"
    return "disconnected"


def check_db_health() -> dict[str, Any]:
    """Check MongoDB health without leaking URI or credentials."""
    if not MONGODB_URI:
        return {
            "status": "unconfigured",
            "configured": False,
            "connected": False,
            "database": DATABASE_NAME,
            "error": "MONGODB_URI is not configured.",
        }

    try:
        if _client is None or _db is None:
            if not init_db(force=True):
                return {
                    "status": "unhealthy",
                    "configured": True,
                    "connected": False,
                    "database": DATABASE_NAME,
                    "error": "Unable to reach MongoDB cluster.",
                }
        assert _client is not None and _db is not None
        _client.admin.command("ping")
        counts = {
            name: _db[name].estimated_document_count()
            for name in ALL_COLLECTIONS
        }
        return {
            "status": "healthy",
            "configured": True,
            "connected": True,
            "database": DATABASE_NAME,
            "collections": counts,
        }
    except PyMongoError as exc:
        logger.warning("MongoDB health ping failed (%s).", type(exc).__name__)
        return {
            "status": "unhealthy",
            "configured": True,
            "connected": False,
            "database": DATABASE_NAME,
            "error": f"Database ping failed ({type(exc).__name__}).",
        }


def sync_machines(machines_records: list[dict[str, Any]]) -> int:
    """Idempotently upsert fleet machine metadata into the 'machines' collection."""
    db = get_db()
    if db is None or not machines_records:
        return 0

    now = _utcnow()
    ops = [
        UpdateOne(
            {"machineID": int(row["machineID"])},
            {
                "$set": {
                    "machineID": int(row["machineID"]),
                    "model": row.get("model"),
                    "age": int(row["age"]) if row.get("age") is not None else None,
                    "updated_at": now,
                },
                "$setOnInsert": {"created_at": now},
            },
            upsert=True,
        )
        for row in machines_records
    ]

    try:
        res = db[COLLECTION_MACHINES].bulk_write(ops, ordered=False)
        return int(res.upserted_count + res.modified_count)
    except PyMongoError as exc:
        logger.warning("Failed to sync machines to MongoDB (%s).", type(exc).__name__)
        return 0


def _highest_component(rec: dict[str, Any]) -> dict[str, Any]:
    comps = [
        ("comp1", float(rec.get("p_comp1") or 0.0)),
        ("comp2", float(rec.get("p_comp2") or 0.0)),
        ("comp3", float(rec.get("p_comp3") or 0.0)),
        ("comp4", float(rec.get("p_comp4") or 0.0)),
    ]
    key, prob = max(comps, key=lambda item: item[1])
    return {"component": key, "probability": prob}


def persist_predictions_and_alerts(
    as_of: str,
    threshold: float,
    prediction_records: list[dict[str, Any]],
) -> dict[str, int]:
    """Idempotently store prediction batch and alert records with timestamps."""
    db = get_db()
    if db is None or not prediction_records:
        return {"predictions_written": 0, "alerts_written": 0}

    now = _utcnow()
    pred_ops = []
    alert_ops = []

    for rec in prediction_records:
        machine_id = int(rec["machineID"])
        pred_doc = {
            "as_of": as_of,
            "machineID": machine_id,
            "raw_risk": float(rec["raw_risk"]),
            "risk": float(rec["risk"]),
            "risk_percent": float(rec["risk_percent"]),
            "risk_level": str(rec["risk_level"]),
            "alert": bool(rec["alert"]),
            "p_comp1": float(rec["p_comp1"]),
            "p_comp2": float(rec["p_comp2"]),
            "p_comp3": float(rec["p_comp3"]),
            "p_comp4": float(rec["p_comp4"]),
            "model": rec.get("model"),
            "age": int(rec["age"]) if rec.get("age") is not None else None,
            "threshold": float(threshold),
            "updated_at": now,
        }
        pred_ops.append(
            UpdateOne(
                {"as_of": as_of, "machineID": machine_id},
                {"$set": pred_doc, "$setOnInsert": {"created_at": now}},
                upsert=True,
            )
        )

        if bool(rec["alert"]):
            peak = _highest_component(rec)
            alert_doc = {
                **pred_doc,
                "highest_component": peak["component"],
                "highest_component_probability": peak["probability"],
                "status": "active",
            }
            alert_ops.append(
                UpdateOne(
                    {"as_of": as_of, "machineID": machine_id},
                    {"$set": alert_doc, "$setOnInsert": {"created_at": now}},
                    upsert=True,
                )
            )

    predictions_written = 0
    alerts_written = 0

    try:
        pred_res = db[COLLECTION_PREDICTIONS].bulk_write(pred_ops, ordered=False)
        predictions_written = int(pred_res.upserted_count + pred_res.modified_count)
    except PyMongoError as exc:
        logger.warning("Failed to persist predictions to MongoDB (%s).", type(exc).__name__)

    if alert_ops:
        try:
            alert_res = db[COLLECTION_ALERTS].bulk_write(alert_ops, ordered=False)
            alerts_written = int(alert_res.upserted_count + alert_res.modified_count)
        except PyMongoError as exc:
            logger.warning("Failed to persist alerts to MongoDB (%s).", type(exc).__name__)

    return {
        "predictions_written": predictions_written,
        "alerts_written": alerts_written,
    }


def record_simulation_event(
    as_of: str,
    alerts_count: int,
    total_machines: int,
    max_risk_percent: float,
    mode: str = "replay",
    step_index: int | None = None,
    playback_speed_ms: int | None = None,
) -> dict[str, Any] | None:
    """Idempotently record or update a simulation / timestamp evaluation snapshot."""
    db = get_db()
    if db is None:
        return None

    now = _utcnow()
    update_fields: dict[str, Any] = {
        "as_of": as_of,
        "mode": mode,
        "alerts_count": int(alerts_count),
        "total_machines": int(total_machines),
        "max_risk_percent": float(max_risk_percent),
        "recorded_at": now,
    }
    if step_index is not None:
        update_fields["step_index"] = int(step_index)
    if playback_speed_ms is not None:
        update_fields["playback_speed_ms"] = int(playback_speed_ms)

    try:
        doc = db[COLLECTION_SIMULATION_HISTORY].find_one_and_update(
            {"as_of": as_of, "mode": mode},
            {
                "$set": update_fields,
                "$setOnInsert": {"created_at": now},
                "$inc": {"replay_count": 1},
            },
            upsert=True,
            return_document=True,
        )
        return serialize_doc(doc)
    except PyMongoError as exc:
        logger.warning("Failed to record simulation history (%s).", type(exc).__name__)
        return None


def fetch_machines(limit: int = 200) -> list[dict[str, Any]]:
    db = get_db()
    if db is None:
        raise RuntimeError("MongoDB is not connected.")
    docs = list(
        db[COLLECTION_MACHINES]
        .find({})
        .sort("machineID", ASCENDING)
        .limit(limit)
    )
    return serialize_docs(docs)


def fetch_predictions(
    machine_id: int | None = None,
    as_of: str | None = None,
    limit: int = 100,
) -> list[dict[str, Any]]:
    db = get_db()
    if db is None:
        raise RuntimeError("MongoDB is not connected.")
    query: dict[str, Any] = {}
    if machine_id is not None:
        query["machineID"] = int(machine_id)
    if as_of is not None:
        query["as_of"] = as_of
    docs = list(
        db[COLLECTION_PREDICTIONS]
        .find(query)
        .sort([("created_at", DESCENDING), ("risk", DESCENDING)])
        .limit(limit)
    )
    return serialize_docs(docs)


def fetch_alerts(
    machine_id: int | None = None,
    as_of: str | None = None,
    limit: int = 100,
) -> list[dict[str, Any]]:
    db = get_db()
    if db is None:
        raise RuntimeError("MongoDB is not connected.")
    query: dict[str, Any] = {}
    if machine_id is not None:
        query["machineID"] = int(machine_id)
    if as_of is not None:
        query["as_of"] = as_of
    docs = list(
        db[COLLECTION_ALERTS]
        .find(query)
        .sort([("created_at", DESCENDING), ("risk", DESCENDING)])
        .limit(limit)
    )
    return serialize_docs(docs)


def fetch_simulation_history(limit: int = 50) -> list[dict[str, Any]]:
    db = get_db()
    if db is None:
        raise RuntimeError("MongoDB is not connected.")
    docs = list(
        db[COLLECTION_SIMULATION_HISTORY]
        .find({})
        .sort("recorded_at", DESCENDING)
        .limit(limit)
    )
    return serialize_docs(docs)
