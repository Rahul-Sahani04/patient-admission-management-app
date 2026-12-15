# Wardline — Patient Admission Management

A web app where hospital staff manage admitted patients: register a patient,
search and filter the ledger, edit records, delete with confirmation, and mark
patients as discharged. Validation runs in **both** the frontend (instant
feedback) and the backend (authoritative — invalid writes are rejected).

Built for the DScribe | Unriddle Technologies — Software Engineer Intern,
Round 1 task (deadline 16 December 2026, 11:59 PM IST).

---

## 1. Tech stack

| Layer    | Technology |
|----------|------------|
| Frontend | **React + TypeScript + Vite** (`frontend/`) |
| Backend  | **Python + FastAPI** (`backend/`) — per the brief, not Node.js |
| Database | SQLAlchemy ORM over **SQLite** by default (`backend/patients.db`, persists across restarts). Set `DATABASE_URL` to use PostgreSQL or any other SQLAlchemy database — no code changes needed |
| Validation | Pydantic (backend, authoritative) + mirrored rules in TypeScript (frontend) |
| Icons    | Lucide |

## 2. Project structure

```
frontend/                  React + Vite + TypeScript app
  src/
    App.tsx                dashboard state & actions (load, discharge, delete)
    components/            FilterBar, PatientTable, PatientForm, DeleteDialog, Modal, Toast
    services/patientApi.ts the only place that calls fetch()
    lib/validation.ts      frontend validation (mirrors backend rules)
    lib/options.ts         dropdown option lists (fallback; API list preferred)
backend/                   FastAPI app
  app/
    main.py                app setup, CORS, 422 error shape, /api/health
    routes/patients.py     REST endpoints under /api/v1
    schemas.py             Pydantic models + validation rules
    models.py              SQLAlchemy Patient model
    database.py            engine/session (DATABASE_URL or local SQLite file)
    options.py             gender/ward/department/doctor/status lists
  tests/                   pytest API tests (in-memory SQLite)
```

## 3. Run locally

### Backend (port 8000)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The database table is created automatically on startup. Health check:
`GET http://localhost:8000/api/health` → `{"ok": true}`. Interactive API docs:
http://localhost:8000/docs

### Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. In development the Vite server proxies `/api/v1`
to the backend on port 8000 (`frontend/vite.config.ts`), so no CORS or env
setup is needed locally.

### Environment variables (both optional locally)

| Variable | Where | Default | Purpose |
|----------|-------|---------|---------|
| `DATABASE_URL` | backend | `sqlite:///<repo>/backend/patients.db` | e.g. `postgresql://user:pass@host:5432/app_db` |
| `FRONTEND_URL` | backend | `http://localhost:5173,http://127.0.0.1:5173` | CORS origins (comma-separated) when deployed |
| `VITE_API_URL` | frontend | `/api/v1` (dev proxy) | Deployed backend base, e.g. `https://your-api.example.com/api/v1` |

Backend variables can be set in `backend/.env` (copy `.env.example`); the
frontend reads `frontend/.env` via Vite. **No secrets are committed** — both
`.env` files are git-ignored and no credentials exist in the code.

### Tests

```bash
cd backend && pip install -r requirements-dev.txt && python -m pytest tests -q   # 12 tests
cd frontend && npm run build   # type-check (tsc) + production build
```

## 4. Features

- **Add patient** — modal form with frontend validation, then API-checked save
- **List patients** — table on desktop/tablet, cards on mobile; loading, error
  (with retry) and empty states; census strip (total / admitted / discharged)
- **Search by name** — case-insensitive, partial, updates as you type
- **Filter by Ward, Department, Doctor** — independently selectable, combine
  with search and each other, one-click reset
- **Edit patient** — same form, pre-filled, patient ID preserved
- **Delete patient** — confirmation dialog naming the patient; the Delete
  button stays disabled until the acknowledgement box is ticked
- **Mark discharged** — button on admitted rows only; UI updates from the API
  response after the server confirms
- **Responsive** — works on mobile, tablet and desktop; no login/signup (not required)

## 5. API

Base URL: `/api/v1`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/patients` | All patients (newest admission first) |
| GET | `/patients/{id}` | Single patient (`404` if missing) |
| POST | `/patients` | Register patient → `201` |
| PUT | `/patients/{id}` | Full update, ID preserved |
| DELETE | `/patients/{id}` | Delete → `204` |
| PATCH | `/patients/{id}/discharge` | Mark as Discharged (idempotent) |
| GET | `/options` | Dropdown option lists |
| GET | `/api/health` | Health check |

Validation failures return `422` with a clear per-field message:

```json
{ "detail": [ { "field": "age", "message": "Age must be between 0 and 120." } ] }
```

### Validation rules (enforced on frontend **and** backend)

| Field | Rule |
|-------|------|
| `name` | Required; letters separated by single spaces only (`Rahul Sahani` ✓, `Rahul123` ✗) |
| `age` | Required whole number, 0–120 |
| `gender` | Required; one of Male / Female / Other |
| `ward` | Required; one of the configured wards |
| `department` | Required; one of the configured departments |
| `doctor` | Required; one of the configured doctors |
| `admission_date` | Required real calendar date, never in the future |
| `status` | `Admitted` \| `Discharged`, defaults to `Admitted` |

## 6. Data model

```
patients
  id              INTEGER  primary key (autoincrement)
  name            VARCHAR(150)  not null
  age             INTEGER       not null   -- 0..120
  gender          VARCHAR(20)   not null
  ward            VARCHAR(100)  not null
  department      VARCHAR(100)  not null
  doctor          VARCHAR(150)  not null
  admission_date  DATE          not null
  status          VARCHAR(20)   not null   -- default 'Admitted'
  created_at      TIMESTAMP     not null
  updated_at      TIMESTAMP     not null   -- auto-updated
```

Records are stored in the database file/URL above, so they survive server
restarts.

## 7. Screenshots

> TODO before submitting: run the app, capture the screens below, and save
> them under `docs/screenshots/` (create the folder), then uncomment the
> image lines.

- `docs/screenshots/dashboard.png` — census strip, filters and patient table (desktop)
- `docs/screenshots/add-patient.png` — Add Patient form with a validation error
- `docs/screenshots/mobile.png` — patient cards at mobile width (~375px)
- `docs/screenshots/delete-confirm.png` — delete confirmation dialog

<!-- ![Dashboard](docs/screenshots/dashboard.png) -->
<!-- ![Add patient](docs/screenshots/add-patient.png) -->
<!-- ![Mobile](docs/screenshots/mobile.png) -->
<!-- ![Delete confirmation](docs/screenshots/delete-confirm.png) -->

## 8. Submission

> TODO before submitting: deploy both halves and fill these in.

- **GitHub repository:** https://github.com/Rahul-Sahani04/patient-admission-management-app
- **Live frontend:** https://frontend-murex-seven-fy11t2yaq0.vercel.app (Vercel project `frontend`, root directory `frontend/`; `VITE_API_URL=https://patient-backend-coral.vercel.app/api/v1`)
- **Live backend:** https://patient-backend-coral.vercel.app (Vercel project `patient-backend`, root directory `backend/`, FastAPI on the Python runtime; `FRONTEND_URL` set to the live frontend origin for CORS)

Deployment notes: both projects are Git-connected to `main`, so a push redeploys both. Vercel Functions have a read-only filesystem, so a local SQLite file cannot be used in production — the backend uses the pooled Neon Postgres `DATABASE_URL` provisioned by the Vercel Marketplace integration (`patient-admission-db`). If `DATABASE_URL` is unset on Vercel it falls back to an ephemeral SQLite file in `/tmp`; locally it defaults to `backend/patients.db`.

Email both links to **adithya@dscribe.in** with your full name in the subject line.
