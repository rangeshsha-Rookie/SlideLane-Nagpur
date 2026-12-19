# Getting Started & Deployment

This guide covers running **SideLane Nagpur** locally, spinning up the offline Docker + PostGIS stack, and configuring cloud deployments.

---

## 1. Prerequisites

- **Python** `3.12+`
- **Node.js** `20+` and `npm`
- **Docker Desktop** *(optional, for local PostgreSQL + PostGIS)*

---

## 2. Local Backend (`FastAPI` + `Uvicorn`)

```bash
git clone https://github.com/rangeshsha-Rookie/SlideLane-Nagpur.git
cd SlideLane-Nagpur
cp .env.example .env
```

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Verify the server at `http://localhost:8000/health` and interactive OpenAPI docs at `http://localhost:8000/docs`.

---

## 3. Local Frontend (`React 18` + `Vite` + `Leaflet`)

```bash
cd frontend
npm ci
npm run dev
```

The PWA starts on `http://localhost:5173`. Production typecheck & bundle build:

```bash
npm run build
```

---

## 4. Full Local Stack (`Docker Compose` + `PostGIS`)

```bash
docker compose up --build
```

This launches the PostGIS database, runs schema migrations (`PostgreSQL_Schema_v2.1.sql` and `Migration_008_SideLane_Sync.sql`), hydrates Nagpur seed data, and starts the API + frontend containers.

---

## 5. Environment Variables

| Variable | Component | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | Backend | PostgreSQL + PostGIS `asyncpg` connection string |
| `DEMO_MODE` | Backend | `true` enables screened staging lanes & demo staff logins; set `false` for live NMC pilots |
| `JWT_SIGNING_KEY` | Backend | Secret key for signing role-scoped staff JWTs |
| `SESSION_HASH_SALT` | Backend | Daily salt for Zero-PII SHA-256 `session_hash` deduplication |
| `CORS_ORIGINS` | Backend | Comma-separated allowed frontend origins |
| `VITE_API_BASE_URL` | Frontend | Base URL of the deployed FastAPI backend |
| `VITE_STREETVIEW_BASE_URL` | Frontend | Public read-only CDN/storage base URL for entrance & side-view photos |

---

## 6. Cloud Deployment Architecture

- **Frontend:** Cloudflare Workers / Pages (`npm run build` → `dist/`)
- **Backend API:** Heroku (`Procfile`: `uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}`)
- **Database & Photo Storage:** Supabase PostgreSQL (`PostGIS` extension enabled) + public read-only `street-view-images` storage bucket
