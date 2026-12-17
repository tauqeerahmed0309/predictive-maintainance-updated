import os
from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[1]
PROJECT_DIR = Path(__file__).resolve().parents[2]

# Load local .env files if present without overriding platform environment variables
for _env_path in (BACKEND_DIR / ".env", PROJECT_DIR / ".env"):
    if _env_path.exists():
        load_dotenv(_env_path, override=False)


def _resolve_artifact_dir(env_name: str, folder_name: str) -> Path:
    """Resolve an artifact directory from env var, repo root, or backend root."""
    raw = os.getenv(env_name, "").strip()
    if raw:
        candidate = Path(raw).expanduser()
        if candidate.is_absolute():
            return candidate
        backend_rel = (BACKEND_DIR / candidate).resolve()
        if backend_rel.exists():
            return backend_rel
        return (PROJECT_DIR / candidate).resolve()

    repo_default = PROJECT_DIR / folder_name
    if repo_default.exists():
        return repo_default

    backend_default = BACKEND_DIR / folder_name
    if backend_default.exists():
        return backend_default

    return repo_default


def _resolve_file(env_name: str, default_path: Path) -> Path:
    raw = os.getenv(env_name, "").strip()
    if not raw:
        return default_path
    candidate = Path(raw).expanduser()
    if candidate.is_absolute():
        return candidate
    backend_rel = (BACKEND_DIR / candidate).resolve()
    if backend_rel.exists():
        return backend_rel
    return (PROJECT_DIR / candidate).resolve()


MODEL_DIR = _resolve_artifact_dir("MODEL_DIR", "models")
DATA_DIR = _resolve_artifact_dir("DATA_DIR", "data")

MODEL_FILES = {
    "comp1": MODEL_DIR / "lgbm_y_comp1.txt",
    "comp2": MODEL_DIR / "lgbm_y_comp2.txt",
    "comp3": MODEL_DIR / "lgbm_y_comp3.txt",
    "comp4": MODEL_DIR / "lgbm_y_comp4.txt",
    "any": MODEL_DIR / "lgbm_y_any.txt",
}

CALIBRATOR_PATH = MODEL_DIR / "isotonic_calibrator.pkl"
CONFIG_PATH = MODEL_DIR / "model_config.json"
RISK_HISTORY_PATH = _resolve_file("RISK_HISTORY_PATH", DATA_DIR / "risk_history.csv")
TEST_START_STR = os.getenv("TEST_START", "2015-11-24").strip() or "2015-11-24"

ALERT_THRESHOLD = 0.3333

# Runtime & server configuration
PORT = int(os.getenv("PORT", "8000"))
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()
ENVIRONMENT = os.getenv("ENVIRONMENT", "development").strip() or "development"
PREDICTION_CACHE_MAX_SIZE = max(1, int(os.getenv("PREDICTION_CACHE_MAX_SIZE", "64")))

# MongoDB Atlas configuration
MONGODB_URI = os.getenv("MONGODB_URI", "").strip()
DATABASE_NAME = os.getenv("DATABASE_NAME", "predictive_maintenance").strip() or "predictive_maintenance"

# CORS configuration (never allow insecure wildcard '*' with credentials)
DEFAULT_LOCAL_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]


def get_cors_origins() -> list[str]:
    """Build explicit normalized CORS origin list from env vars + local dev defaults."""
    origins: list[str] = list(DEFAULT_LOCAL_ORIGINS)

    frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
    if frontend_url and frontend_url != "*":
        origins.append(frontend_url)

    raw_origins = os.getenv("CORS_ORIGINS", "").strip()
    if raw_origins:
        for item in raw_origins.split(","):
            cleaned = item.strip().rstrip("/")
            if cleaned and cleaned != "*":
                origins.append(cleaned)

    # Deduplicate while preserving order
    return list(dict.fromkeys(origins))


CORS_ORIGINS = get_cors_origins()
CORS_ORIGIN_REGEX = os.getenv(
    "CORS_ORIGIN_REGEX",
    r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
).strip() or None
