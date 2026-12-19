# SideLane Nagpur (`v2.2`)

**Zero-Hardware Side-Lane Parking & Dynamic Curb Diversion for Nagpur (`Sitabuldi` · `Dharampeth` · `Sadar`)**

[![CI](https://img.shields.io/github/actions/workflow/status/rangeshsha-Rookie/SlideLane-Nagpur/ci.yml?branch=main&label=CI%20%28pytest%20%2B%20vite%29)](.github/workflows/ci.yml)
[![Docs](https://img.shields.io/github/actions/workflow/status/rangeshsha-Rookie/SlideLane-Nagpur/docs.yml?branch=main&label=Docs%20Site)](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/)
[![Stack](https://img.shields.io/badge/Stack-React%2018%20%7C%20FastAPI%20%7C%20PostGIS-2563EB)](#tech-stack--testing)
[![Open Standard](https://img.shields.io/badge/Standard-OMF%20CDS%20Aligned-0D9488)](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/data-dictionary/)
[![Languages](https://img.shields.io/badge/UI-EN%20%7C%20मराठी%20%7C%20हिन्दी-D97706)](https://slidelane-nagpur.rangeshsha.workers.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-1E293B)](LICENSE)

[**Live App**](https://slidelane-nagpur.rangeshsha.workers.dev) ·
[**Demo Video (9:16)**](https://drive.google.com/file/d/11ceOV-smL4TNSBKoemJ1oBGWq8LgHtH6/view?usp=sharing) ·
[**Swagger API**](https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/docs) ·
[**Documentation Portal**](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/) ·
[**Quick Start**](#quick-start) ·
[**Contributing**](CONTRIBUTING.md)

---

## Table of Contents

- [Overview & Nagpur Benchmarks](#overview--nagpur-benchmarks)
- [Why SideLane?](#why-sidelane)
- [Key Features](#key-features)
- [Screenshots](#screenshots)
- [Architecture & Documentation](#architecture--documentation)
- [Quick Start](#quick-start)
- [Tech Stack & Testing](#tech-stack--testing)
- [Roadmap, Security & License](#roadmap-security--license)

---

## Overview & Nagpur Benchmarks

Nagpur's commercial arteries (**Sitabuldi, Dharampeth, Sadar**) choke during peak hours even while legal side lanes and private compounds `50–100 m` away sit underused. **SideLane Nagpur** diverts 2-wheelers, compact 4-wheelers, and quick-stop riders off main roads with **₹0 street sensors** and **zero app download**.

**Nagpur Pilot Benchmarks ([`data/seeds_v2/`](data/seeds_v2/Nagpur_Parking_Zones_v2.csv)):**
- **Sitabuldi (`ZONE-SIT`):** `>22,300` illegal parking cases/year · Peak $V/C = 1.265$ (**LOS F**) · **₹1,65,309/hr** congestion loss (Patni et al., 2017).
- **Dharampeth (`ZONE-DHA`):** `~1,500` 2W + `230` 4W peak demand (`~7,500 sq. m.`) · ITDP Nagpur NMT audits completed (2024–25).
- **Sadar (`ZONE-SAD`) & Citywide:** `>78,000` cases in `295` days (`51` zones) · Mangalwari Bazar projected `1,022` weekday / `1,784` weekend ECS.

> Full corridor data & methodology: [**Why SideLane & Benchmarks**](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/why-sidelane/)

---

## Why SideLane?

| Ground Problem | SideLane Solution |
| :--- | :--- |
| **App-install friction** for 5–15 min errands | **Pre-Choke QR PWA (`<3s`):** Instant browser map with `15m Express`, `5m PUDO`, and `Loading` bays. |
| **Unauthorized alleys & overcharging** | **NMC Rate Shield + Audit Gate:** Verified street-view photos, width tags, and `₹5`/`₹10` official rate proof. |
| **Stale "ghost slots" & blocked lanes** | **120-Min TTL + Auto-Quarantine:** Exponential decay to `? Uncertain`; `2` flags pause a blocked bay for `+2h` with `#2` reroute. |
| **Sensor CAPEX & dashboard fatigue** | **Human-in-the-Loop (`₹0` HW):** Shopkeepers tap a 4-button **Overflow Brake**; Track-B watchmen issue digital passes. |

---

## Key Features

- **Driver PWA (`EN` / `मराठी` / `हिन्दी`):** 3-state Google-Maps-style bottom sheet, `250m`/`650m`/`1km` search radius, IST time-slot rules, Satellite/Landmarks/Boundary layers, and 1-tap `#2` reroute.
- **Shopkeeper & Watchman Portal:** Role-scoped access, 4-state **Overflow Brake** (`OPEN`/`FILLING`/`FULL`/`BLOCKED`), and Track-B digital pass issuing (`₹5`/`₹10`/`₹20`) with live revenue share.
- **NMC Governance & GIS Console:** `60–80%` SFPark kerb band analytics, interactive GIS corridor map, strict RBAC triage, Geo Guard lane onboarding, and CSV export.
- **Pre-Choke QR Studio:** Multilingual Pole Boards (`A3`), Standees (`A5`), and Gate Stickers downloadable as `PNG`, `JPG`, `SVG`, or print PDF.

---

## Screenshots

> **Watch the 3.5-Minute End-to-End Mobile Walkthrough:** [SideLane Nagpur `9:16` Demo Video](https://drive.google.com/file/d/11ceOV-smL4TNSBKoemJ1oBGWq8LgHtH6/view?usp=sharing)

Captured on [`slidelane-nagpur.rangeshsha.workers.dev`](https://slidelane-nagpur.rangeshsha.workers.dev) (`9:16` mobile viewport):

| Driver Map (`3-State Sheet`) | Lane Details & Street View | Watchman Digital Pass | NMC GIS & QR Studio |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/live_mobile/02_driver_map_split_peek.png" width="210" alt="Driver Map Split Peek" /> | <img src="docs/screenshots/live_mobile/04_lane_details_streetview.png" width="210" alt="Lane Details Street View" /> | <img src="docs/screenshots/live_mobile/05_watchman_digital_pass.png" width="210" alt="Watchman Digital Pass" /> | <img src="docs/screenshots/live_mobile/12_qr_poster_preview.png" width="210" alt="QR Pole Board Preview" /> |

<details>
<summary>View all 12 mobile walkthrough screens (or explore the Docs Portal)</summary>

| Driver Map — Minimized | मराठी UI + `4W कार` | Active Parked & Rate Shield | Feedback & Helpline |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/live_mobile/01_driver_map_minimized.png" width="190" alt="Driver Map Minimized" /> | <img src="docs/screenshots/live_mobile/03_marathi_4w_filter.png" width="190" alt="Marathi 4W Filter" /> | <img src="docs/screenshots/live_mobile/09_active_parked_rate_shield.png" width="190" alt="Active Parked Rate Shield" /> | <img src="docs/screenshots/live_mobile/08_feedback_helpline_modal.png" width="190" alt="Feedback Helpline Modal" /> |

| Shopkeeper Overflow Brake | NMC Impact & GIS | Admin Ops & Audit | QR Studio Controls |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/live_mobile/10_shopkeeper_overflow_brake.png" width="190" alt="Shopkeeper Overflow Brake" /> | <img src="docs/screenshots/live_mobile/06_nmc_impact_gis_mobile.png" width="190" alt="NMC Impact GIS" /> | <img src="docs/screenshots/live_mobile/11_nmc_admin_ops_triage.png" width="190" alt="NMC Admin Ops Triage" /> | <img src="docs/screenshots/live_mobile/07_qr_poster_studio_mobile.png" width="190" alt="QR Studio Controls" /> |

</details>

---

## Architecture & Documentation

SideLane Nagpur connects a **Zero-PII Driver PWA**, a **Real-Time Occupancy & Trust Engine (`WebSocket + 30s REST`)**, **Shopkeeper/Watchman Human Sensors**, and the **NMC GIS & Governance Console** aligned with **OMF Curb Data Specification (CDS)**.

| Documentation Page | What It Covers |
| :--- | :--- |
| [**Architecture & Database**](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/architecture/) | Full Mermaid system flow, WebSocket fan-out, and `18`-table PostGIS schema |
| [**Why SideLane & ADRs**](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/why-sidelane/) | Nagpur corridor benchmarks (`Sitabuldi`, `Dharampeth`, `Sadar`) & design decisions |
| [**OMF CDS & Data Dictionary**](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/data-dictionary/) | Curb modes, `parking_candidates` fields, and `DATA_CLASSIFICATION` rules |
| [**API & RBAC Reference**](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/api-reference/) | Live endpoints, JWT role scopes, and `curl` / JSON examples |
| [**Field Ops & Troubleshooting**](https://rangeshsha-rookie.github.io/SlideLane-Nagpur/field-operations/) | 3-Phase Nagpur rollout, QR deployment, and common fixes |

---

## Quick Start

Drivers require **zero login**. Staff and NMC portals use role-scoped access configured via `.env` (or in-app `DEMO_MODE=true` role presets).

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

---

## Tech Stack & Testing

| Layer | Technologies & Verification |
| :--- | :--- |
| **Backend** | Python `3.12`, FastAPI, Uvicorn, SQLAlchemy `2.0` (`asyncpg`), WebSockets · [`backend/app/main.py`](backend/app/main.py) |
| **Frontend** | React `18`, TypeScript, Vite, Leaflet, `en`/`mr`/`hi` i18n, offline cache · [`frontend/src/`](frontend/src) |
| **Database** | PostgreSQL + PostGIS (`18` tables, `9` ENUMs, GIST spatial indexes) · [`PostgreSQL_Schema_v2.1.sql`](backend/app/db/migrations/PostgreSQL_Schema_v2.1.sql) |
| **Automated CI** | `23` pytest cases (auth, RBAC, endpoints, ingestion) + Vite TypeScript build · [`backend/tests/`](backend/tests) · [`.github/workflows/ci.yml`](.github/workflows/ci.yml) |

---

## Roadmap, Security & License

- [x] **v2.2 Core Platform:** Zero-PII 3-state Driver PWA, Shopkeeper/Watchman portal, NMC GIS & RBAC, QR Studio, PostGIS schema.
- [ ] **Phase 1 Pilot (Days 1–30):** Sitabuldi Modi Lanes `1–3` + `5` Track-B compounds (`DEMO_MODE=false`, `Field_Verified` only).
- [ ] **Phase 2–3 Scale:** Dharampeth & Sadar corridors → Citywide OMF `CDS` curb feed & Maha-Metro / `Aapli Bus` integration.

**Governance:** [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`SECURITY.md`](SECURITY.md) · [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) · [`CHANGELOG.md`](CHANGELOG.md) · [MIT License](LICENSE)

### Team & Contact

| Member | Email | LinkedIn |
| :--- | :--- | :--- |
| **Rangesh Gupta** | [`rangeshsha@gmail.com`](mailto:rangeshsha@gmail.com) | [LinkedIn](https://linkedin.com/in/rangesh-gupta) |
| **Nikhil Prajapati** | [`prajapatinikhil598@gmail.com`](mailto:prajapatinikhil598@gmail.com) | [LinkedIn](https://www.linkedin.com/in/nikhil-prajapati-6948123b5) |
| **Uttam Maurya** | [`uttammaurya7167@gmail.com`](mailto:uttammaurya7167@gmail.com) | [LinkedIn](https://www.linkedin.com/in/uttam-maurya7167) |
