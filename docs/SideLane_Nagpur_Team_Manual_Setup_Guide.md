# SideLane Nagpur (v2.2) — Manual-Only Team, Laptop & Field Setup Checklist

> [!NOTE]
> **Manual-Only Scope:** Code generation (`React`/`FastAPI`/`SQL`/`Dockerfiles`), package manifests (`npm`/`pip` sub-dependencies), and test suites are handled automatically by AI agents and package managers. This checklist covers **only** what your team must manually install, sign up for, configure, test on phones, or collect in Nagpur.

---

## 1. Locked Tech Stack Reference *(Installed via `pip` / `npm` During Build)*

* **Frontend PWA:** `React 18` + `Vite` + `TypeScript` + `Tailwind CSS`, `react-leaflet` / `leaflet` (~42 KB), `OpenStreetMap` raster tiles, `i18next` (`en`, `mr`, `hi`), `Vitest` + React Testing Library + `Playwright`.
* **Backend & Real-Time:** `Python 3.12` + `FastAPI` + `Uvicorn` + `Pydantic v2` + `SQLAlchemy 2.0 (async)` + `asyncpg` + `GeoAlchemy2` + `NumPy` / `Pandas` / `SciPy`, `FastAPI WebSockets` (`/ws/occupancy/{zone_id}`) + `30s` REST fallback, `pytest` + `httpx`.
* **Database & GIS:** `PostgreSQL 15` + `PostGIS 3.x` (`postgis/postgis:15-3.4` Docker image, GIST indexes, `ST_DWithin`).
* **External Map / Deep-Link APIs (Zero Paid Keys Needed):** `OpenStreetMap` raster tiles, Google Maps URL deep-link (`entrance_latitude`, `entrance_longitude`) / `OSRM`, `WhatsApp` (`wa.me`) share links, `OMF CDS`-aligned REST endpoints (`OpenAPI_Specification_v1.1.yaml`).

---

## 2. PC / Laptop Manual Downloads & Installations *(Har Developer Machine)*

| Tool / Software | Purpose | Manual Setup Requirement |
| :--- | :--- | :--- |
| **OS & Hardware** | Windows 10/11 (64-bit) / macOS / Ubuntu | Minimum `8 GB` RAM (`16 GB` recommended for running Docker PostGIS + Vite + Playwright simultaneously). Enable **WSL2** on Windows. |
| **Python `3.12.x`** | Backend runtime (`python.org`) | Tick **"Add python.exe to PATH"** during Windows installation (`pip` + `venv` included). |
| **Node.js LTS (`20.x`) + `npm`** | Frontend Vite/Vitest/Playwright runtime (`nodejs.org`) | Standard LTS installer. |
| **Docker Desktop** | Local `postgis/postgis:15-3.4` DB + offline Metro Buildathon demo | Enable WSL2 backend on Windows (or manually install local **PostgreSQL 15 + PostGIS 3.x** via Stack Builder if skipping Docker). |
| **Git + GitHub Auth** | Repo push/pull & CI triggers (`git-scm.com`) | Set `git config --global user.name` & `user.email`. |
| **VS Code (IDE)** | Code review, `.env` editing (`code.visualstudio.com`) | Install Python, TypeScript, and Tailwind extensions (*optional DB GUI: DBeaver or pgAdmin*). |
| **GitHub Student Pack** | Unlocks cloud credits & 1-yr free domains | Verify student ID / college email at `education.github.com/pack`. |
| **Heroku CLI / Azure CLI** | Backend cloud deploy CLI (`heroku` or optional `az`) | Install **Heroku CLI** if deploying via CLI; Azure also deploys cleanly via GitHub Actions / Azure Portal. |
| **Playwright Browsers** | Mobile viewport QA (`TST-UI-01`) | Run `npx playwright install` once after cloning the frontend repo. |

---

## 3. Manual Cloud Accounts, Hosting & Domain Setup *(Team Lead)*

| Layer | Provider | Manual Action Required |
| :--- | :--- | :--- |
| **Code & CI/CD** | **GitHub** | Create team repository, add collaborator permissions, keep **GitHub Actions** enabled (`pytest` PostGIS container + `Vitest`). |
| **Frontend PWA** | **Vercel** OR **Cloudflare Pages** *(Free)* | Create project linked to GitHub `frontend/` directory root. |
| **Backend (`FastAPI + WebSocket`)** | **Heroku** *(`$13/mo` Student Pack credits — zero cold start)* **OR** **Azure** *(`$100` Student credit)* | • **Heroku:** Activate `$13/mo` Student Pack credit on Eco/Basic dyno (keeps FastAPI + WebSockets warm with zero sleep delay).<br>• **Azure:** Provision App Service / Container Apps with **WebSockets = On** and **Always On** enabled. |
| **Database (`PostgreSQL 15 + PostGIS 3.x`)** | **Supabase** OR **Neon** *(Free Tier — fastest)* **OR** **Azure Database for PostgreSQL** | • **Supabase / Neon:** Create DB $\rightarrow$ run `CREATE EXTENSION IF NOT EXISTS postgis;` in SQL Editor $\rightarrow$ copy `DATABASE_URL`.<br>• **Azure PostgreSQL:** Create Flexible Server and allow-list `POSTGIS` in Server Parameters. |
| **Short QR Domain** | **`.tech` / `.app` / `.me`** *(1 Year Free via Student Pack)* | Claim short domain (e.g. `sidelane.app` — `.app` enforces HTTPS for PWA GPS/camera) and point DNS to Vercel/Cloudflare Pages **before printing QR posters**. |

---

## 4. Manual Environment Variables & Secrets Configuration

Keep `.env` out of Git; set these values manually on local machines and cloud dashboards (Vercel / Heroku / Azure):

* `DATABASE_URL` — Supabase / Neon / Azure connection string or local Docker PostGIS URI
* `JWT_SIGNING_KEY` — Strong manually generated random secret key
* `SESSION_HASH_SALT` — Rotating random salt for Zero-PII SHA-256 driver session dedup
* `CORS_ORIGINS` — Deployed `.app`/`.tech`/`vercel.app` frontend URL + `http://localhost:5173`
* `DEMO_MODE` — `true` during offline hackathon/Metro demos; **`false`** for live Nagpur pilot runs
* *(Zero Paid External Keys Needed: OSM tiles, Google Maps URL handoff, and zero-OTP driver flow require no Google Maps billing key or SMS/Twilio account.)*

---

## 5. Figma Manual Plugin Steps *(Designer Laptop)*

Live Figma file (`gm3rZTilnTIdP4446eNaKA`, `17` frames `1A–6A`) is already built. Only manual UI plugin steps remain ([SideLane_Nagpur_Figma_Manual_Guide.md](SideLane_Nagpur_Figma_Manual_Guide.md)):
1. Grant **Figma edit access** to team designers.
2. Run inside Figma plugin UI: **`Figmap` / `Mapsicle`** (`Sitabuldi, Nagpur` map fills), **`QR Code Generator`** (final locked short URL into `Screen 6A`), and *(optional)* **`Autoflow`**.
3. Use `Ctrl+Shift+K` (`Place Image`) to swap placeholder frames with real surveyed street photos.

---

## 6. Mobile Devices, Nagpur Field Survey & Print Kit *(Non-Laptop)*

1. **Test Smartphones:** `2–3` **budget Android phones** for live 4G/3G load checks (`<3s`), Chrome GPS-denial fallback, camera QR scanning, and Google Maps entrance handoff testing.
2. **Ground Survey Kit (`Sitabuldi`, `Dharampeth`, `Sadar`):**
   * Phone with **OSM `StreetComplete`** *(optional quick lane-tag capture)* + [SideLane_Nagpur_Tomorrow_Survey_Final_Sheet.xlsx](SideLane_Nagpur_Tomorrow_Survey_Final_Sheet.xlsx)
   * Capture **`entrance_latitude/longitude`**, bay GPS, width (`2W_Only` / `Compact_4W_Hatchback` / `All_4W_Incl_SUV`), capacity, lighting (`street_lit`), **`landmark_cue`**, and **`2–3` photos** per lane.
   * Record **15-min pre-pilot kerbside counts + 30-driver search-time intercepts** (`Sitabuldi Main Rd`, `WHC Rd`, `Mount Rd`).
3. **Stakeholder Consents & Prints:**
   * Signed Track-B owner consent sheets (`source_reference` for `chk_owner_auth_requires_consent`) + clinic/office watchman contacts (`Screen 3B`).
   * Print high-contrast **Yellow/Black A3 Pre-Choke Pole Boards** & **Shop Counter QR Standees** (`Screen 6B`) + *(optional)* **NFC stickers** only after short domain DNS is locked.
   * NMC GIS & tariff check: confirm 51-zone GIS shapefiles (`nmcegov@gmail.com`) and May 2025 promotional status at Sitabuldi Multi-Level Lot.

---

## 7. Team Skill Sets Required

| Role | Core Skills |
| :--- | :--- |
| **Backend & PostGIS Engineer** | Python 3.12, FastAPI (REST + WebSockets), SQLAlchemy 2.0 / GeoAlchemy2, PostgreSQL/PostGIS (`ST_DWithin`, constraints), JWT RBAC, Docker Compose, Heroku/Azure deploy, `pytest`. |
| **Frontend PWA & Map Engineer** | React 18, TypeScript, Tailwind CSS, `Leaflet`/OSM markers & zoom ergonomics, mobile responsive PWA (`<500 KB` budget, `localStorage`), `i18next` (`en`/`mr`/`hi`). |
| **UI/UX & Marathi Copy Reviewer** | Figma plugins (`Figmap`, `QR Code Generator`), outdoor high-contrast QA, natural **मराठी / हिन्दी** street wording review. |
| **Nagpur Field Ops & Pilot Lead** | Smartphone GPS accuracy, 15-min kerbside traffic baseline counts, Sitabuldi/Dharampeth/Sadar shopkeeper & Track-B watchman onboarding, physical A3/standee placement. |
