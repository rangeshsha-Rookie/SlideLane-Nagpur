# SideLane Nagpur (`v2.2`) — Zero-Hardware Side-Lane Parking & Dynamic Curb Diversion

> **Pilot Corridors:** Sitabuldi (`ZONE-SIT`) · Dharampeth & Shankar Nagar (`ZONE-DHA`) · Sadar (`ZONE-SAD`)  
> **Live App:** [`slidelane-nagpur.rangeshsha.workers.dev`](https://slidelane-nagpur.rangeshsha.workers.dev) · **Live API:** [`Swagger (/docs)`](https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/docs) · **Technical Docs:** [`rangeshsha-rookie.github.io/SlideLane-Nagpur`](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/)

[![CI](https://img.shields.io/github/actions/workflow/status/rangeshsha-Rookie/SlideLane-Nagpur/ci.yml?branch=main&label=CI%20%28pytest%20%2B%20vite%29)](.github/workflows/ci.yml)
[![Docs](https://img.shields.io/github/actions/workflow/status/rangeshsha-Rookie/SlideLane-Nagpur/docs.yml?branch=main&label=Docs%20Site)](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/)
[![Stack](https://img.shields.io/badge/Stack-React%2018%20%7C%20FastAPI%20%7C%20PostGIS-2563EB)](#tech-stack--repository-layout)
[![Open Standard](https://img.shields.io/badge/Standard-OMF%20CDS%20Aligned-0D9488)](#end-to-end-architecture-modules-14--omf-cds)
[![Languages](https://img.shields.io/badge/UI-EN%20%7C%20मराठी%20%7C%20हिन्दी-D97706)](https://slidelane-nagpur.rangeshsha.workers.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-1E293B)](LICENSE)

---

## How SideLane Works

Commercial arteries in Nagpur (**Sitabuldi, Dharampeth, Sadar**) choke during peak hours even when legal side lanes and private compounds `50–100 m` away sit underused. **SideLane Nagpur** diverts 2-wheelers, compact 4-wheelers, and quick-stop riders off main roads with **₹0 street sensors** and **zero app download**:

1. **Pre-Choke QR → Instant Web Map (`<3s`):** Drivers scan a pole board or shop standee (`100–200 m` upstream) and see verified side-lane entrances, street-view photos, width suitability, and official NMC rates (`₹5 / 2 hrs` 2W, `₹10` Track-B 4W).
2. **NMC Rate Shield & `#2` Reroute:** Tapping *"I Parked Here"* starts a 2-hour timer, walk-back pin, and official rate proof—plus 1-tap `#2` reroute and automatic `2h` quarantine if a lane is blocked.
3. **Human-in-the-Loop Live Supply:** Side-lane shopkeepers tap a 4-button **Overflow Brake** (`OPEN`/`FILLING`/`FULL`/`BLOCKED`), while Track-B compound watchmen issue digital passes (`+1 Pass`).
4. **Municipal Governance & GIS:** NMC & Traffic Police monitor `60–80%` kerb utilization, triage encroachments, approve surveyed lanes via Geo Guard, and print multilingual QR signage.

> **3.5-Minute End-to-End Walkthrough Video:** *(Recording in progress — `verified_local_app_demo_captioned.mp4` will be linked here once finalized.)*

---

## Why Smart-Parking Projects Fail — & How SideLane Solves It

| Ground Failure Mode | Why Standard Apps / Sensor Demos Fail | SideLane Nagpur (`v2.2`) Solution |
| :--- | :--- | :--- |
| **"2-Minute Friction" Psychology** | Expects riders to install an app, pass OTP, and walk 200 m for a 10-min errand. | **Pre-Choke QR + `EXPRESS_15M` & `5m PUDO`:** Zero-install PWA intercepts riders upstream; lane mouths absorb 5–15 min quick stops. |
| **Unauthorized Alleys & "Vasooli"** | Sends drivers into unverified alleys (towing, dark lanes, ₹30+ overcharging) or puts SUVs in `4.5 m` lanes. | **Audit Gate + NMC Rate Shield + Footprint Tags:** `Remote_Screened` blocked in production; `street_lit` + photos required; Rate Shield proves ₹5/₹10 caps. |
| **"Ghost Slots" & Stale Data** | Drivers forget to tap exit; app displays false open slots until commuters stop trusting it. | **120-Min TTL + Honest `? Uncertain`:** `20m` exponential decay transitions to **`? Uncertain — Legal & Safe to Check`** at `30m` (plus `>=14d` hourly prior). |
| **Shopkeeper Fatigue & Sensor CAPEX** | Waits years for ground magnetic/ESP8266/ALPR sensors or expects busy shops to run complex dashboards. | **Incentive Split + Track-B Watchmen (`₹0` Hardware):** Side-lane shops get landmark credit + 4-button **Overflow Brake**; watchmen log check-ins by issuing ₹10 passes. |
| **Blocked Lanes / Encroachments** | Keeps routing drivers into jammed or pandal-blocked lanes for hours. | **2-Report Auto-Quarantine + `#2` Reroute:** `>=2` flags in `30m` (or `1` verifier flag) quarantine the bay for `+2h` and trigger 1-tap `#2` reroute. |

---

## Nagpur Pilot Benchmarks ([`data/seeds_v2/`](data/seeds_v2/Nagpur_Parking_Zones_v2.csv))

| Corridor | Recorded Enforcement / Demand Pressure | Verified Congestion & Infrastructure Benchmark |
| :--- | :--- | :--- |
| **`ZONE-SIT` — Sitabuldi** | **>22,300** illegal parking cases/year (#1 hotspot) | Peak $V/C = \mathbf{1.265}$ (**LOS F**); **₹1,65,309/hr** congestion loss (Patni et al., 2017); NSSCDCL ₹5 Cr lot underutilized due to hidden approaches. |
| **`ZONE-DHA` — Dharampeth** | Showroom spillover on **WHC Rd**; half of **Central Bazaar Rd** double-parked | Peak demand **`~1,500` 2W + `230` 4W** (`~7,500 sq. m.`); ITDP Nagpur NMT audits completed (2024–25). |
| **`ZONE-SAD` — Sadar** | Peak **Mount Rd** accumulation = **`66` ECS** | **Mangalwari Bazar** 2025 projected demand: `1,022` weekday / `1,784` weekend ECS *(RITES `837` printed vs. `838` computed ECS preserved).* |
| **City-Wide Context** | **>78,000** illegal parking cases in `295` days (`51` zones, `75` roads) | Overall parking **LOS 3**; On-street paid parking **LOS 4 ("Not Available")**; zero open polygon/coordinate API. |

---

## End-to-End Architecture (`Modules 1–4 × OMF CDS`)

```mermaid
flowchart TD
    subgraph Discovery["Module 1 & 2: Zero-PII Driver PWA + Occupancy & Trust Engine (OMF CDS Curbs & Events)"]
        A["Pre-Choke Pole QR / Shop Standee (?hub=ZONE-SIT)"] --> B["Driver PWA | EN / मराठी / हिं | 2W / 4W / 15m Express / 5m PUDO / Loading"]
        B --> C["Side-Lane-First Ranker (<=400m) + Entrance Photo + Landmark Cue"]
        C --> D["Navigate to (entrance_lat, entrance_lon)"]
        D -->|Parked| E["I Parked Here (+1, 120m TTL) -> Walk-Back Pin + Timer + NMC Rate Shield"]
        D -->|Full / Blocked| F["1-Tap #2 Reroute -> Signal Logged -> 2 Flags/30m Auto-Quarantines (+2h)"]
        E -->|Departure| G["Leaving (-1) / Geofence Exit Prompt / 120m Auto-TTL"]
    end

    subgraph Supply["Module 3 & 4: Verifiers, Track-B Watchmen & NMC Console (OMF CDS Metrics)"]
        H["Side-Lane Shopkeeper: 4-Button Overflow Brake (w=0.85)"] --> I["FastAPI WebSocket (/ws/occupancy/zone) + 30s REST Fallback"]
        J["Track-B Watchman: +1 Issue ₹10 Pass / -1 Exit (w=0.90)"] --> I
        I --> B
        F & G & E --> K["NMC Console: 60-80% Kerb Band, GIS Map, Circuit-Breaker Triage, Geo Guard, CSV"]
    end
```

---

## Live Deployed Mobile Walkthrough (`9:16`)

Captured directly from [`slidelane-nagpur.rangeshsha.workers.dev`](https://slidelane-nagpur.rangeshsha.workers.dev) on a `390×844` mobile viewport:

| Driver Map — Minimized | Driver Map — Split Peek | मराठी UI + `4W कार` | Lane Details & Street View |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/live_mobile/01_driver_map_minimized.png" width="190" alt="Driver Map Minimized" /> | <img src="docs/screenshots/live_mobile/02_driver_map_split_peek.png" width="190" alt="Driver Map Split Peek" /> | <img src="docs/screenshots/live_mobile/03_marathi_4w_filter.png" width="190" alt="Marathi 4W Filter" /> | <img src="docs/screenshots/live_mobile/04_lane_details_streetview.png" width="190" alt="Lane Details Street View" /> |

| Active Parked & Reroute | Feedback & Helpline | Shopkeeper Overflow Brake | Watchman Digital Pass |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/live_mobile/09_active_parked_rate_shield.png" width="190" alt="Active Parked Rate Shield" /> | <img src="docs/screenshots/live_mobile/08_feedback_helpline_modal.png" width="190" alt="Feedback Helpline Modal" /> | <img src="docs/screenshots/live_mobile/10_shopkeeper_overflow_brake.png" width="190" alt="Shopkeeper Overflow Brake" /> | <img src="docs/screenshots/live_mobile/05_watchman_digital_pass.png" width="190" alt="Watchman Digital Pass" /> |

| NMC Impact & GIS | Admin Ops & Audit | QR Studio Controls | QR Pole Board Preview |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/live_mobile/06_nmc_impact_gis_mobile.png" width="190" alt="NMC Impact GIS" /> | <img src="docs/screenshots/live_mobile/11_nmc_admin_ops_triage.png" width="190" alt="NMC Admin Ops Triage" /> | <img src="docs/screenshots/live_mobile/07_qr_poster_studio_mobile.png" width="190" alt="QR Studio Controls" /> | <img src="docs/screenshots/live_mobile/12_qr_poster_preview.png" width="190" alt="QR Pole Board Preview" /> |

---

## Quickstart & Demo Access

```bash
git clone https://github.com/rangeshsha-Rookie/SlideLane-Nagpur.git
cd SlideLane-Nagpur
cp .env.example .env
```

```powershell
# Backend (FastAPI + Python 3.12)
cd backend && python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pytest -v
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

```bash
# Frontend (React 18 + Vite + Leaflet)
cd frontend && npm ci && npm run dev
```

### Demo Accounts (`DEMO_MODE=true`)

Drivers require **zero login**. To test staff and municipal portals on [`slidelane-nagpur.rangeshsha.workers.dev`](https://slidelane-nagpur.rangeshsha.workers.dev):

| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Shopkeeper** | `shopkeeper@sidelane.nagpur` | `demo1234` | Sitabuldi · 4-Button Overflow Brake (`OPEN`/`FILLING`/`FULL`/`BLOCKED`) |
| **Watchman** | `watchman@sidelane.nagpur` | `demo1234` | Dharampeth · Track-B `₹5`/`₹10`/`₹20` Digital Pass & 50% share counter |
| **Verifier** | `verifier@sidelane.nagpur` | `demo1234` | Sitabuldi · Field-audit gate & Partner onboarding review |
| **NMC Admin** | `admin@sidelane.nagpur` | `demo1234` | `ALL` Zones · Triage, quarantine override, Geo Guard & audit logs |

---

## Tech Stack & Repository Layout

| Layer | Stack & Key Files |
| :--- | :--- |
| **Backend API & Engines** | Python 3.12, FastAPI, Uvicorn, SQLAlchemy 2.0 (`asyncpg`), WebSockets · [`backend/app/main.py`](backend/app/main.py) · [`occupancy_engine.py`](backend/app/services/occupancy_engine.py) · [`trust_engine.py`](backend/app/services/trust_engine.py) · [`recommender.py`](backend/app/services/recommender.py) |
| **Frontend PWA** | React 18, TypeScript, Vite, Leaflet, `en`/`mr`/`hi` i18n, offline cache · [`DriverMapPage.tsx`](frontend/src/pages/DriverMapPage.tsx) · [`VerifierPage.tsx`](frontend/src/pages/VerifierPage.tsx) · [`AdminOpsPage.tsx`](frontend/src/pages/AdminOpsPage.tsx) · [`NmcDashboard.tsx`](frontend/src/pages/NmcDashboard.tsx) · [`QrPosterPage.tsx`](frontend/src/pages/QrPosterPage.tsx) |
| **PostgreSQL + PostGIS** | `18` tables, `9` ENUMs, GIST spatial indexes, Nagpur bbox guard · [`PostgreSQL_Schema_v2.1.sql`](backend/app/db/migrations/PostgreSQL_Schema_v2.1.sql) · [`seed_loader.py`](data/seed_loader.py) · [`ingest_field_survey.py`](data/ingest_field_survey.py) |
| **Tests & CI** | `23` pytest cases + Vite TypeScript build · [`backend/tests/`](backend/tests) · [`.github/workflows/ci.yml`](.github/workflows/ci.yml) |

> **Full Technical & Operational Manual:** Deep architecture decisions (ADRs), OMF CDS Data Dictionary, API `curl`/JSON examples, and the 3-Phase Nagpur Rollout Plan are hosted on our [**Documentation Portal**](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/).

---

## Roadmap, Governance & Contact

* [x] **v2.2 Core Platform:** Zero-PII 3-state Driver PWA, Shopkeeper/Watchman portal, NMC GIS & RBAC, QR Studio, PostGIS `18`-table persistence.
* [ ] **Phase 1 Pilot (Days 1–30):** Sitabuldi Modi Lanes `1–3` + `5` Track-B compounds (`DEMO_MODE=false`, `Field_Verified` only).
* [ ] **Phase 2–3 Scale:** Dharampeth & Sadar corridors → Citywide OMF `CDS` open curb feed & `Aapli Bus` / Maha-Metro feeder integration.

**Governance:** [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`SECURITY.md`](SECURITY.md) · [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) · [`CHANGELOG.md`](CHANGELOG.md) · [MIT License](LICENSE)  
**Maintainer:** [`rangeshsha-Rookie`](https://github.com/rangeshsha-Rookie) · [`rangeshsha@gmail.com`](mailto:rangeshsha@gmail.com)
