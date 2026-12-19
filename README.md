# SideLane Nagpur (v2.2) — Zero-Hardware Side-Lane Parking & Dynamic Curb Diversion

> **Junction 2027 Hackathon — Problem 1: Hidden Parking in Nagpur's Side Lanes**  
> **Pilot Corridors:** Sitabuldi (`ZONE-SIT`) · Dharampeth & Shankar Nagar (`ZONE-DHA`) · Sadar (`ZONE-SAD`)  
> **Live App:** [`slidelane-nagpur.rangeshsha.workers.dev`](https://slidelane-nagpur.rangeshsha.workers.dev) · **Live API:** [`Health`](https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/health) · [`Swagger UI (/docs)`](https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/docs) · [`ReDoc (/redoc)`](https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/redoc)  
> **Docs Portal:** [`rangeshsha-rookie.github.io/SlideLane-Nagpur`](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/) · **Repository:** [`rangeshsha-Rookie/SlideLane-Nagpur`](https://github.com/rangeshsha-Rookie/SlideLane-Nagpur) · **Maintainer:** [`rangeshsha@gmail.com`](mailto:rangeshsha@gmail.com)

[![CI](https://img.shields.io/github/actions/workflow/status/rangeshsha-Rookie/SlideLane-Nagpur/ci.yml?branch=main&label=CI%20%28pytest%20%2B%20vite%29)](.github/workflows/ci.yml)
[![Stack](https://img.shields.io/badge/Stack-React%2018%20%7C%20FastAPI%20%7C%20PostGIS-2563EB)](#7-repository-architecture--tech-stack)
[![Hardware](https://img.shields.io/badge/Street%20Hardware-Zero%20Sensors%20(Day--1)-059669)](#2-why-smart-parking-projects-fail--how-sidelane-solves-it)
[![Standard](https://img.shields.io/badge/Open%20Standard-OMF%20CDS%20Aligned-0D9488)](#3-evidence-base--four-module-signal-stack)
[![Figma](https://img.shields.io/badge/Figma%20Prototype-17%20Screens%20%7C%2048%20Flows-7C3AED)](https://www.figma.com/design/gm3rZTilnTIdP4446eNaKA)
[![Languages](https://img.shields.io/badge/UI%20Languages-EN%20%7C%20मराठी%20%7C%20हिन्दी-D97706)](#5-uiux-design-system--interactive-figma-prototype)
[![License: MIT](https://img.shields.io/badge/License-MIT-1E293B)](LICENSE)

---

## In 30 Seconds: How SideLane Works *(For Judges, Civic Officers & Non-Tech Readers)*

* **The Everyday Problem:** In busy Nagpur markets like **Sitabuldi, Dharampeth, and Sadar**, riders park along the main road and choke traffic—even when legal, safe side lanes just `50–100 m` away sit empty. Drivers skip side lanes because they **cannot see where the turn-off is**, **don't know if parking there is legal**, and **fear ₹30–₹50 illegal overcharging, dark alleys, or towing**.
* **How SideLane Fixes It (No App Install, No Street Sensors):**
  1. **Scan Before the Bottleneck:** `100–200 m` before a choked market signal (or on a shop counter / WhatsApp link), a driver scans a QR code and opens a webpage in `<3` seconds—no login or Play Store download.
  2. **See the Exact Turn-Off & Official Rate:** The screen shows a real photo of the side-lane entrance (*"Turn left after Bata Showroom • ₹5 / 2 hrs"*), whether it fits a 2-wheeler or compact car, and routes directly to the lane mouth.
  3. **Park With Protection:** Tapping *"I Parked Here"* unlocks a 2-hour timer, a walk-back pin, and an **Official NMC Rate Shield** proving the legal fee—or a 1-tap **`#2` Reroute** button if a vendor/tempo has blocked the alley.
  4. **Local Shopkeepers & Watchmen Keep It Live:** Side-lane shopkeepers tap `FULL` when their lane nears capacity so their shutter stays clear; evening compound watchmen issue ₹10 digital passes (`+1 Pass`) and earn a per-vehicle share.
  5. **City Officials See Real Relief:** NMC and Traffic Police get a live dashboard showing which main roads cleared up, where encroachments keep happening, and which verified lanes are ready for signage.

> **3.5-Minute End-to-End Walkthrough Video:** *(Recording in progress — `verified_local_app_demo_captioned.mp4` will be linked here once finalized.)*
> **Full Engineering Story & Phased Rollout Plan:** See [`docs/ENGINEERING_JOURNEY_AND_GROUND_ROLLOUT.md`](docs/ENGINEERING_JOURNEY_AND_GROUND_ROLLOUT.md) for how we gathered & verified datasets, solved ground edge cases across iterations, and structured the 3-phase Nagpur deployment.

---

## 1. Executive Summary

Main commercial arteries across Nagpur choke during peak hours not because parking space does not exist nearby, but because connecting side lanes and off-hours private compounds a few metres away are **invisible from moving traffic, legally ambiguous, unverified for width/lighting, and exposed to informal overcharging ("vasooli")**.

**SideLane Nagpur** is a **zero-hardware-first civic mobility platform** that diverts 2-wheelers, compact 4-wheelers, quick-stop riders, and delivery/PUDO vehicles off congested main roads into verified side lanes and Day-1 Track-B partner compounds—without spending a single rupee on ground sensors, ALPR cameras, or powered LED poles.

* **Zero App Download / Zero Login for Drivers:** Pre-choke QR boards (`100–200 m` before bottlenecks) and shop-counter/WhatsApp links open a lightweight React PWA (`<500 KB` target budget) directly to `(entrance_latitude, entrance_longitude)` with entrance photos and landmark cues.
* **Dual-Track Supply From Day 1:** Pairs public municipal side lanes (`NMC_Authorized`) with Day-1 semi-authorized clinic/office/coaching compound tie-ups (`Owner_Authorized_Micro_Lot`) so rollout is never blocked by months of municipal tender delays.
* **Policy & Open-Standard Aligned:** Built to operationalize **Maharashtra's Proof of Parking policy**, **IIT Bombay NPTEL (`581_Parking`) carriageway preservation**, **MV Act Sec. 122/177 visibility/kerbside restrictions**, **GBNRTC SEMA transit-feeder relief (`Aapli Bus` / Maha-Metro)**, **`SFpark` 60–80% healthy kerb band**, and **OMF Curb Data Specification (`CDS`)**.

---

## 2. Why Smart-Parking Projects Fail — & How SideLane Solves It

Instead of copying sensor-heavy western demos, we audited Indian mobility platforms (*Get My Parking*, *Park+*, *Parkobot*, *ParkSaarthi*), global research (*SFpark*, *Google KDD '19*, *ParkSense*, *PocketParker*, *PNNL Dynamic Curbs*, *Arup*, *Parksy*, *Cleverciti*, *Taipei PMDO*), and street-hardware repos (`techzeero` `ESP8266`/ultrasonic) to solve five real-world failure modes:

| Ground Failure Mode | Why Standard Apps / Sensor Demos Fail | SideLane Nagpur (`v2.2`) Design Solution |
| :--- | :--- | :--- |
| **"2-Minute Friction" Psychology** | Expects riders to install an app, pass OTP, and walk 200 m for a 10-min medicine/parcel stop. | **Pre-Choke QR (`?hub=ZONE-SIT`) + `EXPRESS_15M` & `5m PUDO`:** Zero install/login PWA intercepts riders upstream; lane mouths absorb 5-min drop-offs & 15-min Express stops (`12-min` countdown alert). |
| **Unauthorized Alleys, Towing & "Vasooli"** | Sends drivers into unverified alleys (resident disputes / towing / dark alleys / ₹30 overcharging) or puts SUVs in `4.5 m` lanes. | **Audit Gate (`F3.2`) + NMC Rate Shield + Footprint Tags:** `Remote_Screened` & `Unverified_Candidate` lanes are blocked at DB/API level; `street_lit = TRUE` + `2–3` photos required; **Rate Shield** proves `₹5 / 2 hrs` official caps; `max_vehicle_footprint` separates `2W_Only` vs. `Compact_4W_Hatchback`. |
| **"Ghost Slots" & Stale Crowdsourcing** | Drivers forget to tap exit; app displays false open slots until commuters stop trusting it. | **120-Min TTL + Honest `? Uncertain` + Geofence Prompt:** `CHECK_IN` auto-expires at `120m`; `20m` exponential decay transitions to **`? Uncertain — Legal & Safe to Check`** at `30m` (plus `>=14d` hourly prior)—never fabricates open capacity. |
| **Shopkeeper Fatigue & Hardware CAPEX** | Assumes busy shopkeepers will manage complex dashboards or waits years for ground magnetic/ESP8266/ALPR sensors. | **Incentive Split + Day-1 Track-B Watchmen (`₹0` Street Sensors):** Main-street shops host counter QR standees passively; side-lane shops get landmark credit + 4-button **Overflow Brake** (`OPEN/FILLING/FULL/BLOCKED`); Track-B watchmen log check-ins passively by issuing ₹10 digital passes (`+1 Pass`). |
| **Blocked Lanes / Hawker Encroachment** | Keeps routing drivers into jammed or pandal-blocked lanes for hours. | **2-Report Auto-Quarantine Circuit Breaker + Instant `#2` Reroute:** `>=2` `Blocked_Encroached`/`Unsafe_Dark` flags in `30m` (or `1` verifier flag) quarantine the bay for `+2h` and trigger 1-tap `#2` reroute. |

---

## 3. Evidence Base & Four-Module Signal Stack

### 3.1 Verified Nagpur Pilot Benchmarks ([`data/seeds_v2/Nagpur_Parking_Zones_v2.csv`](data/seeds_v2/Nagpur_Parking_Zones_v2.csv))

| Corridor | Recorded Enforcement / Demand Pressure | Verified Congestion & Infrastructure Benchmark |
| :--- | :--- | :--- |
| **`ZONE-SIT` — Sitabuldi** | **>22,300** illegal parking cases/year (#1 hotspot in Nagpur) | Peak $V/C = \mathbf{1.265}$ (**LOS F**); **₹1,65,309/hr** congestion loss (Patni et al., 2017); NSSCDCL ₹5 Cr automated lot (`240` 2W, `22` 4W) underutilized due to hidden approaches. |
| **`ZONE-DHA` — Dharampeth & Shankar Nagar** | Showroom kerbside spillover on **WHC Rd**; half of **Central Bazaar Rd** lost to double parking | Peak demand **`~1,500` 2W + `230` 4W** (`~7,500 sq. m.`); ITDP Nagpur NMT audits completed (2024–25). |
| **`ZONE-SAD` — Sadar** | Peak **Mount Rd** accumulation = **`66` ECS** (`32` cars, `32` 2W) | **Mangalwari Bazar** 2025 projected demand: `1,022` ECS weekday / `1,784` ECS weekend. *(RITES Draft CMP Table 2.34 conflict of **`837` printed vs. `838` computed ECS** explicitly preserved.)* |
| **City-Wide Context** | **>78,000** illegal parking cases in `295` days across `51` zones (`75` surveyed roads) | Overall parking **LOS 3**; On-street paid parking **LOS 4 ("Not Available")**; zero open polygon/coordinate API. |

### 3.2 Architecture & End-to-End Flow (`Modules 1–4` × `OMF CDS`)

```mermaid
flowchart TD
    subgraph Discovery["Module 1 & 2: Zero-PII Driver PWA + Occupancy & Trust Engine (OMF CDS Curbs & Events)"]
        A["Pre-Choke Pole QR / Shop Counter Standee / WA Link (?hub=ZONE-SIT)"] --> B["PWA Loads | EN / मराठी / हिं | 2W / Compact-4W / 15m Express / 5m PUDO"]
        B --> C["Side-Lane-First Ranker (<=400m) + Entrance Photo + Landmark Cue"]
        C --> D["Navigate to (entrance_lat, entrance_lon) via Google Maps / OSRM"]
        D -->|Parked| E["Tap 'I Parked Here (+1)' (+120m TTL) -> Walk-Back Pin + 2h/15m Timer + NMC Rate Shield"]
        D -->|Full / Blocked| F["1-Tap Instant #2 Reroute -> Signal Logged -> 2 Flags/30m Auto-Quarantines Bay (+2h)"]
        E -->|Departure| G["Tap 'Leaving (-1)' / Geofence Exit Prompt / 120m Auto-TTL"]
    end

    subgraph Supply["Module 3 & 4: Verifiers, Track-B Watchmen & NMC Console (OMF CDS Metrics)"]
        H["Side-Lane Shopkeeper: 4-Button Overflow Brake (w=0.85)"] --> I["FastAPI WebSocket (/ws/occupancy/zone) + 30s REST Fallback"]
        J["Track-B Watchman / Attendant: +1 Issue ₹10 Pass / -1 Exit (w=0.90)"] --> I
        I --> B
        F & G & E --> K["NMC Console: 60-80% Kerb Band, ITE Dwell/Turnover, Circuit-Breaker Triage, Field Audit Gate, CSV"]
    end
```

---

## 4. Algorithmic Integrity & Trust Rules

*(Engine constants labeled as **Proposed Engineering Settings** until empirically calibrated against live Nagpur pilot telemetry)*:

* **Zero-Hardware Occupancy Engine ([`occupancy_engine.py`](backend/app/services/occupancy_engine.py)):**
  * `estimated_available = verified_total_cap - estimated_occupied` (NULL/0 capacity $\rightarrow$ `Unknown`; `< 0` $\rightarrow$ `Invalid_OverCapacity` + audit flag).
  * Exponential freshness half-life **`HALF_LIFE_MIN = 20.0`**, confidence floor **`30.0%`**, stale cutoff **`STALE_CUTOFF_MIN = 30.0`** $\rightarrow$ `Unknown_Stale` (*"Availability Uncertain — Legal & Safe to Check"* + optional `>=14d` hourly baseline tagged `Estimated Data`).
  * Dual-threshold hysteresis: hold `Likely_Full` until `free_pct >= 20.0%`; trigger `Likely_Full` below `10.0%`.
* **Anti-Spam, Weighted Trust & Circuit Breaker ([`trust_engine.py`](backend/app/services/trust_engine.py)):**
  * Weights: `Authorized_Verifier = 1.00`, `Parking_Attendant = 0.90`, `Shopkeeper = 0.85`, `Resident = 0.70`, `Crowd_Driver = 0.50` (`quorum >= 2`).
  * Daily salted SHA-256 `session_hash` deduplicates per `(session_hash, parking_id)` within **`15 minutes`** (`HTTP 429`).
  * `>= 2` distinct `Blocked_Encroached` / `Unsafe_Dark` complaints within **`30 minutes`** (or `1` authenticated verifier/shopkeeper block flag) set `temporarily_blocked_until = NOW() + 120m`.
* **Side-Lane-First Recommender ([`recommender.py`](backend/app/services/recommender.py)):**
  * Excludes `placeholder_flag = TRUE`, `Unverified_Candidate`, `Remote_Screened`, active `temporarily_blocked_until`, disallowed `operating_hours_rules`, and incompatible `max_vehicle_footprint`.
  * Uses **`1.3×` pedestrian detour factor** (`walk_back_minutes = (haversine_m * 1.3) / 72.0` at `1.2 m/s`) and ranks verified side lanes / Track-B lots within **`400 m`** ahead of `Off_Street_*` overflow.

---

## 5. Live Deployed Mobile Walkthrough (`9:16`) & Design System

Every screenshot below is captured **directly from the live deployed production site** ([`slidelane-nagpur.rangeshsha.workers.dev`](https://slidelane-nagpur.rangeshsha.workers.dev)) on a `390×844` (`9:16`) mobile viewport—**no mockups or generated UI**:

| Driver Map — Minimized (`9:16`) | Driver Map — Split Peek (`9:16`) | मराठी UI + `4W कार` (`9:16`) | Lane Details & Street View (`9:16`) |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/live_mobile/01_driver_map_minimized.png" width="190" alt="Live Driver Map Minimized" /> | <img src="docs/screenshots/live_mobile/02_driver_map_split_peek.png" width="190" alt="Live Driver Map Split Peek" /> | <img src="docs/screenshots/live_mobile/03_marathi_4w_filter.png" width="190" alt="Live Marathi 4W Filter" /> | <img src="docs/screenshots/live_mobile/04_lane_details_streetview.png" width="190" alt="Live Lane Details Street View" /> |

| Active Parked & Reroute (`9:16`) | Feedback & Helpline (`9:16`) | Shopkeeper Overflow Brake (`9:16`) | Watchman Digital Pass (`9:16`) |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/live_mobile/09_active_parked_rate_shield.png" width="190" alt="Live Active Parked Rate Shield" /> | <img src="docs/screenshots/live_mobile/08_feedback_helpline_modal.png" width="190" alt="Live Feedback Helpline Modal" /> | <img src="docs/screenshots/live_mobile/10_shopkeeper_overflow_brake.png" width="190" alt="Live Shopkeeper Overflow Brake" /> | <img src="docs/screenshots/live_mobile/05_watchman_digital_pass.png" width="190" alt="Live Watchman Digital Pass" /> |

| NMC Impact & GIS (`9:16`) | Admin Ops & Audit (`9:16`) | QR Studio Controls (`9:16`) | QR Pole Board Preview (`9:16`) |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/live_mobile/06_nmc_impact_gis_mobile.png" width="190" alt="Live NMC Impact GIS" /> | <img src="docs/screenshots/live_mobile/11_nmc_admin_ops_triage.png" width="190" alt="Live NMC Admin Ops Triage" /> | <img src="docs/screenshots/live_mobile/07_qr_poster_studio_mobile.png" width="190" alt="Live QR Studio Controls" /> | <img src="docs/screenshots/live_mobile/12_qr_poster_preview.png" width="190" alt="Live QR Pole Board Preview" /> |

Built for **100,000 lux Indian outdoor legibility** (`#F7F8FA` off-white surfaces, `#0F172A` slate ink $\ge 7:1$ WCAG AAA contrast, double-encoded color + icon + `2px` border + bold tabular pills, `48–56 px` touch targets) and backed by our [**Live Interactive Figma Design System (`v2.2`)**](https://www.figma.com/design/gm3rZTilnTIdP4446eNaKA).

*(Full screen button inventory in [`docs/SideLane_Nagpur_UI_UX_Simulation_Blueprint.md`](docs/SideLane_Nagpur_UI_UX_Simulation_Blueprint.md); manual Figma plugin guide in [`docs/SideLane_Nagpur_Figma_Manual_Guide.md`](docs/SideLane_Nagpur_Figma_Manual_Guide.md).)*

---

## 6. Quickstart (Local Backend, Frontend & Docker)

### 6.1 Clone & Environment Setup
```bash
git clone https://github.com/rangeshsha-Rookie/SlideLane-Nagpur.git
cd SlideLane-Nagpur
cp .env.example .env
```

### 6.2 Run Backend API & Tests (`FastAPI` + `Python 3.12`)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pytest -v
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
* Health check: `GET http://localhost:8000/health` · Zones: `GET http://localhost:8000/api/v1/zones` · Side-Lane Recommender: `GET http://localhost:8000/api/v1/parking/nearby?lat=21.1436&lon=79.0835`

### 6.3 Run Frontend PWA (`React 18` + `Vite` + `Leaflet`)
```bash
cd frontend
npm install
npm run dev
```

### 6.4 Offline Demo Stack (`Docker Compose` + `PostGIS`)
```bash
docker compose up --build
```
*(Follow [`docs/SideLane_Nagpur_Team_Manual_Setup_Guide.md`](docs/SideLane_Nagpur_Team_Manual_Setup_Guide.md) for Vercel/Cloudflare Pages, Heroku `$13/mo` Student Pack / Azure `$100` backend deploy using [`Procfile`](Procfile), Supabase/Neon PostGIS setup, and `.tech`/`.app`/`.me` short QR domains.)*

### 6.5 Judge & Evaluator Demo Credentials (`DEMO_MODE=true`)

Drivers require **zero login**. For **Shopkeeper / Watchman** and **NMC Admin** evaluation on [`slidelane-nagpur.rangeshsha.workers.dev`](https://slidelane-nagpur.rangeshsha.workers.dev), use the scoped demo accounts below (disabled when `DEMO_MODE=false` in production pilots):

| Role | Email | Password | Scope & Capabilities |
| :--- | :--- | :--- | :--- |
| **Shopkeeper** | `shopkeeper@sidelane.nagpur` | `demo1234` | Sitabuldi · 4-Button Overflow Brake (`OPEN`/`FILLING`/`FULL`/`BLOCKED`) |
| **Watchman** | `watchman@sidelane.nagpur` | `demo1234` | Dharampeth · Track-B `₹5`/`₹10`/`₹20` Digital Pass & 50% share counter |
| **Verifier** | `verifier@sidelane.nagpur` | `demo1234` | Sitabuldi · Field-audit gate & Partner onboarding review |
| **NMC Admin** | `admin@sidelane.nagpur` | `demo1234` | `ALL` Zones · Full triage, quarantine override, Geo Guard & audit logs |

### 6.6 Environment Variables Reference (`.env.example`)

| Variable | Where Used | Purpose |
| :--- | :--- | :--- |
| `DATABASE_URL` | Backend (`FastAPI`) | PostgreSQL + PostGIS `asyncpg` connection string |
| `DEMO_MODE` | Backend (`FastAPI`) | `true` enables screened staging lanes & demo staff presets; set `false` for live NMC pilot |
| `JWT_SIGNING_KEY` | Backend (`FastAPI`) | Secret key for signing scoped staff JWT tokens |
| `SESSION_HASH_SALT` | Backend (`FastAPI`) | Daily salt for Zero-PII SHA-256 `session_hash` deduplication |
| `CORS_ORIGINS` | Backend (`FastAPI`) | Allowed frontend origins (`https://slidelane-nagpur.rangeshsha.workers.dev`) |
| `VITE_API_BASE_URL` | Frontend (`Vite`) | Deployed FastAPI base URL |
| `VITE_STREETVIEW_BASE_URL` | Frontend (`Vite`) | Public read-only street-view photo CDN base URL |

---

## 7. Repository Architecture & Tech Stack

| Layer | Implementation in Repo | Key Files |
| :--- | :--- | :--- |
| **Backend API & Engines** | Python 3.12, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.0 (async), `asyncpg`, `httpx`, WebSockets (`/ws/occupancy/{zone_id}`) | [`backend/app/main.py`](backend/app/main.py) · [`auth.py`](backend/app/api/v1/auth.py) · [`occupancy.py`](backend/app/api/v1/occupancy.py) · [`verification.py`](backend/app/api/v1/verification.py) · [`complaints.py`](backend/app/api/v1/complaints.py) · [`feedback.py`](backend/app/api/v1/feedback.py) · [`analytics.py`](backend/app/api/v1/analytics.py) |
| **Frontend PWA** | React 18, TypeScript, Vite, Leaflet (`OpenStreetMap`), 3-state Google-Maps mobile sheet (`Minimized ↔ Peek ↔ Expanded`), IST Flex-Zones & Loading/Zepto filter, `en/mr/hi` i18n, offline `localStorage` fallback | [`DriverMapPage.tsx`](frontend/src/pages/DriverMapPage.tsx) · [`VerifierPage.tsx`](frontend/src/pages/VerifierPage.tsx) · [`AdminOpsPage.tsx`](frontend/src/pages/AdminOpsPage.tsx) · [`NmcDashboard.tsx`](frontend/src/pages/NmcDashboard.tsx) · [`QrPosterPage.tsx`](frontend/src/pages/QrPosterPage.tsx) · [`FeedbackSupportModal.tsx`](frontend/src/components/FeedbackSupportModal.tsx) |
| **PostgreSQL + PostGIS** | `18` tables, `9` ENUMs, GIST spatial indexes, Nagpur bbox constraint, `placeholder_flag` quarantine | [`PostgreSQL_Schema_v2.1.sql`](backend/app/db/migrations/PostgreSQL_Schema_v2.1.sql) · [`Migration_008_SideLane_Sync.sql`](backend/app/db/migrations/Migration_008_SideLane_Sync.sql) · [`seed_loader.py`](data/seed_loader.py) · [`ingest_field_survey.py`](data/ingest_field_survey.py) |
| **Automated Tests & CI** | Unit, RBAC, PostGIS geo guards, field-survey ingestion, partner/watchman & Stage 2/6 wiring tests | [`test_core_engines.py`](backend/tests/test_core_engines.py) · [`test_stage2_api.py`](backend/tests/test_stage2_api.py) · [`test_api_rbac_and_geo.py`](backend/tests/test_api_rbac_and_geo.py) · [`test_stage6_db_wiring.py`](backend/tests/test_stage6_db_wiring.py) · [`test_partner_and_watchman_api.py`](backend/tests/test_partner_and_watchman_api.py) · [`test_field_survey_ingestion.py`](backend/tests/test_field_survey_ingestion.py) · [`test_master_plan_endpoints.py`](backend/tests/test_master_plan_endpoints.py) · [`ci.yml`](.github/workflows/ci.yml) |

---

## 8. Research, Engineering & Audit Documentation (`docs/`)

> **Data Integrity Rule:** Comparative test cities (*Old Panvel, Vashi, Vasai, Jogeshwari*) remain strictly isolated from Nagpur production seeds.

| Category | Canonical Files in `docs/` & `data/` |
| :--- | :--- |
| **Engineering Story & Rollout** | [`ENGINEERING_JOURNEY_AND_GROUND_ROLLOUT.md`](docs/ENGINEERING_JOURNEY_AND_GROUND_ROLLOUT.md) · [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`SECURITY.md`](SECURITY.md) · [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) · [`CHANGELOG.md`](CHANGELOG.md) |
| **Product, SRS & Blueprint** | [`SideLane_Nagpur_PRD_v2.1.md`](docs/SideLane_Nagpur_PRD_v2.1.md) (v2.2) · [`SideLane_Nagpur_SRS_v2.1.docx`](docs/SideLane_Nagpur_SRS_v2.1.docx) (v2.2) · [`SideLane_Nagpur_Codex_Handover_Blueprint_v2.1.md`](docs/SideLane_Nagpur_Codex_Handover_Blueprint_v2.1.md) |
| **UI/UX & Setup Guides** | [`SideLane_Nagpur_UI_UX_Simulation_Blueprint.md`](docs/SideLane_Nagpur_UI_UX_Simulation_Blueprint.md) · [`SideLane_Nagpur_Figma_Manual_Guide.md`](docs/SideLane_Nagpur_Figma_Manual_Guide.md) · [`SideLane_Nagpur_Team_Manual_Setup_Guide.md`](docs/SideLane_Nagpur_Team_Manual_Setup_Guide.md) |
| **Architecture, API & Math** | [`OpenAPI_Specification_v1.1.yaml`](docs/OpenAPI_Specification_v1.1.yaml) · [`System_Architecture_Document.docx`](docs/System_Architecture_Document.docx) · [`Module_Architecture_Specification.docx`](docs/Module_Architecture_Specification.docx) · [`Occupancy_Engine_Specification.docx`](docs/Occupancy_Engine_Specification.docx) · [`Trust_and_Recommendation_Algorithms.docx`](docs/Trust_and_Recommendation_Algorithms.docx) · [`Database_Architecture_and_ERD_v2.1.docx`](docs/Database_Architecture_and_ERD_v2.1.docx) · [`Database_Migration_Plan.md`](docs/Database_Migration_Plan.md) |
| **Governance, QA & Field Sheet** | [`Technology_Decision_Record.docx`](docs/Technology_Decision_Record.docx) · [`Testing_and_Deployment_Plan_v2.1.docx`](docs/Testing_and_Deployment_Plan_v2.1.docx) · [`Requirements_Traceability_Matrix_v2.1.xlsx`](docs/Requirements_Traceability_Matrix_v2.1.xlsx) · [`SideLane_Nagpur_Phase3_Implementation_Backlog_v2.1.xlsx`](docs/SideLane_Nagpur_Phase3_Implementation_Backlog_v2.1.xlsx) · [`SideLane_Nagpur_Tomorrow_Survey_Final_Sheet.xlsx`](docs/SideLane_Nagpur_Tomorrow_Survey_Final_Sheet.xlsx) |
| **Nagpur Seed Datasets (`_v2`)** | [`Nagpur_Parking_Zones_v2.csv`](data/seeds_v2/Nagpur_Parking_Zones_v2.csv) (`6` zones) · [`Nagpur_Parking_Master_v2.csv`](data/seeds_v2/Nagpur_Parking_Master_v2.csv) (`18` rows) · [`Nagpur_Parking_Tariffs_v2.csv`](data/seeds_v2/Nagpur_Parking_Tariffs_v2.csv) (`16` rows) · [`Nagpur_Traffic_Data_v2.csv`](data/seeds_v2/Nagpur_Traffic_Data_v2.csv) (`34` rows) · [`SideLane_Nagpur_Top80_Remote_Screened_Staging.csv`](data/seeds_v2/SideLane_Nagpur_Top80_Remote_Screened_Staging.csv) |
| **Research & Audit** | [`SideLane_Nagpur_GitHub_Missing_Source_Analysis.docx`](docs/SideLane_Nagpur_GitHub_Missing_Source_Analysis.docx) · [`Final_Engineering_Consistency_and_Readiness_Audit_v2.1.docx`](docs/Final_Engineering_Consistency_and_Readiness_Audit_v2.1.docx) |

---

## 9. Roadmap & Data Citations

### Phased Ground Rollout (`v2.2` → `v3.0`)
- [x] **v2.2 Core Platform:** Zero-PII 3-state Driver PWA (`EN`/`मराठी`/`हिं`), Shopkeeper/Watchman portal, NMC GIS Impact & Admin RBAC, Pre-Choke QR Studio, PostGIS `18`-table persistence.
- [ ] **Phase 1 (Days 1–30 Pilot):** Deploy A3 QR poles in Sitabuldi Modi Lanes `1–3` + `5` Track-B compounds with `DEMO_MODE=false` and `Field_Verified` lanes only.
- [ ] **Phase 2 (Days 31–90 Corridor Scale):** Expand to Dharampeth (`WHC Rd`) and Sadar (`Mount Rd`) with ward-level Traffic Police triage SLAs.
- [ ] **Phase 3 (Citywide Open Curb):** Publish **OMF Curb Data Specification (`CDS`)** feed for navigation apps & `Aapli Bus` / Maha-Metro feeder integration.

### Research & Policy Citations
* **Nagpur Benchmarks:** RITES Draft Comprehensive Mobility Plan (CMP) for Nagpur, Patni et al. (2017) Sitabuldi congestion study, ITDP Nagpur NMT Audits (2024–25), Nagpur Traffic Police enforcement records.
* **Policy & Open Standards:** Maharashtra *Proof of Parking* policy, IIT Bombay NPTEL (`581_Parking`), Motor Vehicles Act Sec. `122`/`177`, GBNRTC SEMA, `SFpark` (`60–80%` kerb band), Open Mobility Foundation (`OMF CDS`), and OpenStreetMap (`© OpenStreetMap contributors`).

---

## Maintainer & Contact
* **GitHub:** [`rangeshsha-Rookie`](https://github.com/rangeshsha-Rookie) · **Repository:** [`SlideLane-Nagpur`](https://github.com/rangeshsha-Rookie/SlideLane-Nagpur)
* **Email:** `rangeshsha@gmail.com`

*Built for civic clarity over hardware hype — keeping Nagpur's main arteries moving, zero-PII, transparent, and field-verified.*
