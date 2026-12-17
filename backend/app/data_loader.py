import logging
import pandas as pd

from app.config import DATA_DIR, PROJECT_DIR  # noqa: F401 - PROJECT_DIR preserved for compatibility

logger = logging.getLogger(__name__)


def load_data():
    """Load required predictive maintenance CSV datasets from configured DATA_DIR."""
    files = {
        "telemetry": "telemetry.csv",
        "errors": "errors.csv",
        "failures": "failures.csv",
        "maintenance": "maintenance.csv",
        "machines": "machines.csv",
    }

    data = {}

    for key, filename in files.items():
        path = DATA_DIR / filename

        if not path.exists():
            raise FileNotFoundError(f"Dataset not found: {path}")

        data[key] = pd.read_csv(path)

    for key in ["telemetry", "errors", "failures", "maintenance"]:
        data[key]["datetime"] = pd.to_datetime(data[key]["datetime"])

    data["telemetry"] = data["telemetry"].sort_values(["machineID", "datetime"])

    logger.info("All datasets loaded successfully from %s.", DATA_DIR)
    for name, df in data.items():
        logger.info("Dataset %s shape=%s", name, df.shape)

    return data
