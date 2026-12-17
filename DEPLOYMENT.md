# Deployment Guide — Predictive Maintenance AI

This guide describes how to deploy the existing **Predictive Maintenance & Component Failure Risk Analysis** application using:

- **Backend**: Render Web Service (FastAPI + LightGBM + PyMongo)
- **Frontend**: Render Static Site (React + Vite)
- **Database**: MongoDB Atlas (`predictive_maintenance`)
- **Source Control**: GitHub

---

## 1. Pre-Deployment Repository Hygiene

A root [`.gitignore`](.gitignore) is included to exclude `.env` files, `.venv/`, `node_modules/`, `dist/`, and `__pycache__/`.

If `frontend/node_modules`, `frontend/dist`, or `backend/app/__pycache__` were committed before `.gitignore` was added, untrack them before pushing to GitHub so platform-specific Windows binaries (such as `@rolldown/binding-win32-x64-msvc`) are not deployed to Linux Render build runners:

```bash
git rm -r --cached frontend/node_modules frontend/dist backend/app/__pycache__
git commit -m "chore: untrack build artifacts and local dependencies"
```

Never commit `.env`, `backend/.env`, or `frontend/.env`.

---

## 2. MongoDB Atlas Setup

1. Create a MongoDB Atlas cluster (M0 Free Tier or higher).
2. Under **Database Access**, create a database user with `readWrite` permissions on the `predictive_maintenance` database (URL-encode special characters in the password if any).
3. Under **Network Access**, add an IP Access List rule permitting Render's outbound connections (add Render static outbound IPs on paid plans, or `0.0.0.0/0` for dynamic outbound IPs on free/starter tiers).
4. Copy the SRV connection string (`mongodb+srv://<username>:<password>@<cluster-url>.mongodb.net/?retryWrites=true&w=majority`).

### Collections & Indexes Managed Automatically

On startup, `backend/app/db.py` creates a shared `MongoClient` and ensures indexes on the `predictive_maintenance` database:

| Collection | Purpose | Uniqueness / Deduplication Key |
| --- | --- | --- |
| `machines` | Fleet hardware metadata synced at startup | `machineID` (unique) |
| `predictions` | Generated 24h prediction batches + timestamps | `(as_of, machineID)` (unique) |
| `alerts` | High-risk alert snapshots (`alert == true`) | `(as_of, machineID)` (unique) |
| `simulation_history` | Historical replay & timestamp evaluation logs | `(as_of, mode)` (unique, increments `replay_count`) |

---

## 3. Backend Deployment (Render Web Service)

### Render Service Settings

| Setting | Value |
| --- | --- |
| **Service Type** | Web Service |
| **Runtime** | Python 3 |
| **Root Directory** | `backend` |
| **Build Command** | `pip install -r requirements.txt` |
| **Start Command** | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| **Health Check Path** | `/health` |

> **Worker Count & Memory Note:** Measured process Working Set after dataset load and inference is ~236 MB. Keep the default single `uvicorn` worker on 512 MB RAM instances (do not add `--workers 2+` unless upgrading instance memory).

### Backend Environment Variables

Configure these in the Render Web Service **Environment** tab:

| Variable | Required | Example / Placeholder | Notes |
| --- | --- | --- | --- |
| `MONGODB_URI` | Yes | `mongodb+srv://<username>:<password>@<cluster-url>.mongodb.net/?retryWrites=true&w=majority` | Atlas connection string |
| `DATABASE_NAME` | Yes | `predictive_maintenance` | Target MongoDB database |
| `FRONTEND_URL` | Yes | `https://<your-frontend-site>.onrender.com` | Exact deployed Render Static Site URL (no trailing slash) |
| `CORS_ORIGINS` | Recommended | `http://localhost:5173,https://<your-frontend-site>.onrender.com` | Comma-separated allowed origins |
| `ENVIRONMENT` | Recommended | `production` | Reported in `/health` |
| `LOG_LEVEL` | Optional | `INFO` | Python logging level |
| `PREDICTION_CACHE_MAX_SIZE` | Optional | `64` | Bounded LRU cache entries in memory |
| `MODEL_DIR` | Optional | `../models` | Override if models live outside repo root |
| `DATA_DIR` | Optional | `../data` | Override if CSVs live outside repo root |
| `RISK_HISTORY_PATH` | Optional | `../data/risk_history.csv` | Override path to risk timeline CSV |
| `TEST_START` | Optional | `2015-11-24` | Start date for `/api/v1/demo-times` |

---

## 4. ML Model & Dataset Artifacts

The backend loads all model and dataset artifacts at startup without modifying weights or training thresholds:

### Model Artifacts (`models/`)
- `lgbm_y_any.txt` (~4.46 MB) — Overall 24h failure LightGBM booster
- `lgbm_y_comp1.txt` (~10.6 KB) — Component 1 LightGBM booster
- `lgbm_y_comp2.txt` (~8.9 KB) — Component 2 LightGBM booster
- `lgbm_y_comp3.txt` (~9.0 KB) — Component 3 LightGBM booster
- `lgbm_y_comp4.txt` (~368 KB) — Component 4 LightGBM booster
- `isotonic_calibrator.pkl` (807 B) — Fitted scikit-learn `IsotonicRegression` calibrator
- `model_config.json` (3.1 KB) — Feature list (112 features), horizon (`24`), threshold (`0.3333333333333333`)

### Dataset Artifacts (`data/`)
- `telemetry.csv` (~80.14 MB)
- `risk_history.csv` (~6.97 MB)
- `errors.csv` (~129 KB)
- `maintenance.csv` (~105 KB)
- `failures.csv` (~24 KB)
- `machines.csv` (~1.6 KB)

### Path Resolution & External Storage Strategy

1. **Current Setup (GitHub-tracked):** All files in `models/` and `data/` are under GitHub's 100 MB per-file hard limit (`telemetry.csv` is ~80.14 MB, though above GitHub's 50 MB warning threshold). When Render clones the repository with Root Directory set to `backend`, `backend/app/config.py` automatically resolves `../models` and `../data`.
2. **If Datasets Grow Beyond 100 MB (Recommended External Storage):**
   - Host `telemetry.csv` and/or `models/` in **Cloudflare R2**, **AWS S3**, or **Google Cloud Storage**, or attach a **Render Persistent Disk** mounted at `/var/data`.
   - Download artifacts into `/var/data/models` and `/var/data/data` (never `/tmp`, as `/tmp` and Render's container filesystem are ephemeral across restarts/deploys) and set `MODEL_DIR=/var/data/models` and `DATA_DIR=/var/data/data`.

---

## 5. Frontend Deployment (Render Static Site)

### Render Static Site Settings

| Setting | Value |
| --- | --- |
| **Service Type** | Static Site |
| **Root Directory** | `frontend` |
| **Build Command** | `npm install && npm run build` |
| **Publish Directory** | `dist` |

### Frontend Environment Variables

| Variable | Required | Value |
| --- | --- | --- |
| `VITE_API_URL` | Yes | `https://<your-backend-service>.onrender.com` (no trailing slash) |

> **Security:** Never place `MONGODB_URI` or backend secrets into `VITE_*` variables—Vite embeds all `VITE_*` variables into client-side JavaScript.

### SPA Routing Rewrite Rule (Required)

Because the React app uses `BrowserRouter` for routes such as `/machines`, `/machines/:machineId`, `/alerts`, `/analytics`, `/simulation`, and `/system-status`, configure a Render **Redirect/Rewrite** rule on the Static Site:

| Source | Destination | Action |
| --- | --- | --- |
| `/*` | `/index.html` | `Rewrite` |

---

## 6. Post-Deployment Verification & Health Checks

1. **API Service Health:**
   `GET https://<your-backend-service>.onrender.com/health`
   Expect HTTP `200` with `"status": "healthy"`, `"models_loaded": true`, `"datasets_loaded": true`, `"history_loaded": true`.

2. **MongoDB Atlas Connectivity:**
   `GET https://<your-backend-service>.onrender.com/health/db`
   Expect HTTP `200` with `"status": "healthy"`, `"connected": true`, `"database": "predictive_maintenance"`.

3. **Prediction & Persistence Check:**
   - `GET https://<your-backend-service>.onrender.com/api/v1/predictions`
   - `GET https://<your-backend-service>.onrender.com/api/v1/records/predictions?limit=5`
   - `GET https://<your-backend-service>.onrender.com/api/v1/records/alerts?limit=5`
   - `GET https://<your-backend-service>.onrender.com/api/v1/records/machines?limit=5`
   - `GET https://<your-backend-service>.onrender.com/api/v1/records/simulation?limit=5`

4. **Frontend Verification:**
   - Open `https://<your-frontend-site>.onrender.com`
   - Visit `/system-status` to verify all diagnostic endpoints pass.
   - Refresh directly on `/machines/1` and `/alerts` to confirm SPA rewrite routing works.

---

## 7. Local Development Setup

### Backend

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env with your local or Atlas MONGODB_URI
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
# Confirm VITE_API_URL=http://127.0.0.1:8000 in frontend/.env
npm run dev
```

---

## 8. Troubleshooting

- **CORS Errors in Browser:** Confirm `FRONTEND_URL` (or `CORS_ORIGINS`) on the Render backend exactly matches the frontend origin (`https://<your-frontend-site>.onrender.com`, no trailing slash), then redeploy/restart the backend.
- **Frontend Calls Wrong Host / Relative URL:** Vite bakes `VITE_API_URL` at build time. After adding or updating `VITE_API_URL` on Render, trigger a manual **Clear build cache & deploy** on the Static Site.
- **404 on Page Refresh (`/machines/1`, `/alerts`):** Verify the Render Static Site rewrite rule `/* -> /index.html` (`Action: Rewrite`) is configured.
- **Cold-Start Timeouts on Render Free Tier:** Free Render web services spin down after inactivity and take ~20–50 seconds to cold-start and load `telemetry.csv`. The Axios client uses a 45-second timeout (`frontend/src/services/api.js`); retry once after wake-up if needed.
- **`/health/db` Returns 503:**
  - Verify `MONGODB_URI` is set without unencoded special characters (`@`, `:`, `/`, `#`) in the password.
  - Verify MongoDB Atlas **Network Access** allows Render's outbound IPs (`0.0.0.0/0` if dynamic).
  - Confirm `dnspython` and `certifi` are installed (included in `backend/requirements.txt`).
- **scikit-learn `InconsistentVersionWarning` on `isotonic_calibrator.pkl`:** The calibrator artifact was saved with scikit-learn `1.6.1`. In verification with scikit-learn `1.10.0`, it loads and predicts cleanly; if strict version matching is desired, pin `scikit-learn==1.6.1` on a compatible Python runtime (`3.11`/`3.12`).
