# SideLane Nagpur (`v2.2`) — Zero-Hardware Side-Lane Parking & Dynamic Curb Diversion

> **Pilot Corridors:** Sitabuldi (`ZONE-SIT`) · Dharampeth & Shankar Nagar (`ZONE-DHA`) · Sadar (`ZONE-SAD`)  
> **Live App:** [`slidelane-nagpur.rangeshsha.workers.dev`](https://slidelane-nagpur.rangeshsha.workers.dev) · **Live API:** [`Health`](https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/health) · [`Swagger (/docs)`](https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/docs) · [`ReDoc (/redoc)`](https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/redoc)  
> **Documentation Portal:** [`rangeshsha-rookie.github.io/SlideLane-Nagpur`](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/)

[![CI](https://img.shields.io/github/actions/workflow/status/rangeshsha-Rookie/SlideLane-Nagpur/ci.yml?branch=main&label=CI%20%28pytest%20%2B%20vite%29)](.github/workflows/ci.yml)
[![Docs](https://img.shields.io/github/actions/workflow/status/rangeshsha-Rookie/SlideLane-Nagpur/docs.yml?branch=main&label=Docs%20Site)](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/)
[![Stack](https://img.shields.io/badge/Stack-React%2018%20%7C%20FastAPI%20%7C%20PostGIS-2563EB)](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/architecture/)
[![Open Standard](https://img.shields.io/badge/Standard-OMF%20CDS%20Aligned-0D9488)](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/architecture/)
[![Languages](https://img.shields.io/badge/UI-EN%20%7C%20मराठी%20%7C%20हिन्दी-D97706)](https://slidelane-nagpur.rangeshsha.workers.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-1E293B)](LICENSE)

---

## What SideLane Does

Commercial arteries in Nagpur (**Sitabuldi, Dharampeth, Sadar**) choke during peak hours even when legal side lanes and private compounds `50–100 m` away sit underused. **SideLane Nagpur** diverts 2-wheelers, compact 4-wheelers, and quick-stop riders off main roads with **₹0 street sensors** and **zero app download**:

1. **Pre-Choke QR → Instant Web Map (`<3s`):** Drivers scan a pole board or shop standee and see verified side-lane entrances, photos, width suitability, and official NMC rates (`₹5 / 2 hrs` 2W, `₹10` Track-B 4W).
2. **NMC Rate Shield & `#2` Reroute:** Tapping *"I Parked Here"* starts a 2-hour timer, walk-back pin, and official rate proof—plus 1-tap `#2` reroute and automatic `2h` quarantine if a lane is blocked.
3. **Human-in-the-Loop Live Supply:** Side-lane shopkeepers tap a 4-button **Overflow Brake** (`OPEN`/`FILLING`/`FULL`/`BLOCKED`), while Track-B compound watchmen issue digital passes (`+1 Pass`).
4. **Municipal Governance & GIS:** NMC & Traffic Police monitor `60–80%` kerb utilization, triage encroachments, approve surveyed lanes via Geo Guard, and print multilingual QR signage.

> **3.5-Minute End-to-End Walkthrough Video:** *(Recording in progress — `verified_local_app_demo_captioned.mp4` will be linked here once finalized.)*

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

## Quickstart

```bash
git clone https://github.com/rangeshsha-Rookie/SlideLane-Nagpur.git
cd SlideLane-Nagpur
cp .env.example .env
```

```powershell
# Backend (FastAPI + Python 3.12)
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pytest -v
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

```bash
# Frontend (React 18 + Vite + Leaflet)
cd frontend
npm ci
npm run dev
```

*(Full Docker + PostGIS, environment variables, and cloud deployment steps are in [**Getting Started**](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/getting-started/).)*

### Demo Access & Role-Scoped Accounts (`DEMO_MODE=true`)

Drivers require **zero login**. For staff & municipal console evaluation on [`slidelane-nagpur.rangeshsha.workers.dev`](https://slidelane-nagpur.rangeshsha.workers.dev):

| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Shopkeeper** | `shopkeeper@sidelane.nagpur` | `demo1234` | Sitabuldi · 4-Button Overflow Brake (`OPEN`/`FILLING`/`FULL`/`BLOCKED`) |
| **Watchman** | `watchman@sidelane.nagpur` | `demo1234` | Dharampeth · Track-B `₹5`/`₹10`/`₹20` Digital Pass & 50% share counter |
| **Verifier** | `verifier@sidelane.nagpur` | `demo1234` | Sitabuldi · Field-audit gate & Partner onboarding review |
| **NMC Admin** | `admin@sidelane.nagpur` | `demo1234` | `ALL` Zones · Triage, quarantine override, Geo Guard & audit logs |

---

## Documentation & Deep-Dive Guides

Everything beyond quickstart lives in our dedicated [**Documentation Site**](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/):

* [**Architecture & OMF CDS Flow**](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/architecture/) — 4-module signal stack, WebSockets, 18-table PostGIS schema, Zero-PII hashing
* [**Engines & Trust Rules**](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/algorithms/) — `20m` exponential decay, `? Uncertain`, `15m` dedup, `2h` auto-quarantine, `1.3×` walk ranker
* [**API & RBAC Reference**](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/api-reference/) — Complete REST/WebSocket endpoint directory & JWT scopes
* [**Field Operations & Rollout**](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/field-operations/) — Nagpur benchmarks, `Top80` → `Field_Verified` pipeline, and 3-phase rollout

---

## Community, License & Contact

* **Governance:** [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`SECURITY.md`](SECURITY.md) · [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) · [`CHANGELOG.md`](CHANGELOG.md)
* **License:** [MIT](LICENSE)
* **Maintainer:** [`rangeshsha-Rookie`](https://github.com/rangeshsha-Rookie) · [`rangeshsha@gmail.com`](mailto:rangeshsha@gmail.com)
