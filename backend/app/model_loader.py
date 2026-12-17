import json
import logging
import joblib
import lightgbm as lgb

from app.config import MODEL_FILES, CALIBRATOR_PATH, CONFIG_PATH

logger = logging.getLogger(__name__)


def load_models():
    """Load all LightGBM boosters, isotonic calibrator, and model configuration JSON."""
    models = {}

    for name, path in MODEL_FILES.items():
        if not path.exists():
            raise FileNotFoundError(f"Missing model: {path}")

        models[name] = lgb.Booster(model_file=str(path))
        logger.info("Loaded model '%s' from %s (%d trees)", name, path.name, models[name].num_trees())

    if not CALIBRATOR_PATH.exists():
        raise FileNotFoundError(f"Missing calibrator artifact: {CALIBRATOR_PATH}")
    calibrator = joblib.load(CALIBRATOR_PATH)

    if not CONFIG_PATH.exists():
        raise FileNotFoundError(f"Missing model configuration: {CONFIG_PATH}")
    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        config = json.load(f)

    logger.info("Loaded calibrator and model configuration (%d features).", len(config.get("features", [])))
    return models, calibrator, config
