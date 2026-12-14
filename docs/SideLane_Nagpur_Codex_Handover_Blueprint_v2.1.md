# SideLane Nagpur — Consolidated Engineering & Codex Development Handover Blueprint v2.2

**Target Event:** Junction 2027 Hackathon (Submission Window: 14–19 December 2026 | Metro Buildathon: 25 December 2026)  
**Problem Statement:** Problem 1 — Hidden Parking in Nagpur's Side Lanes (Sitabuldi, Dharampeth, Sadar)  
**Authoritative Spec Basis (Phase 2.8 Policy, Curb-Engineering & UI/UX Gate Complete):** `SideLane_Nagpur_PRD_v2.1.md` (v2.2), `SideLane_Nagpur_SRS_v2.1.docx`, `SideLane_Nagpur_UI_UX_Simulation_Blueprint.md` (`ui_01`–`ui_09` + Figma `17`-frame prototype `gm3rZTilnTIdP4446eNaKA`), `PostgreSQL_Schema_v2.1.sql`, `Migration_008_SideLane_Sync.sql`, `OpenAPI_Specification_v1.1.yaml`, `Technology_Decision_Record.docx`, and `_v2` Data Engineering Package.

---

## 0. Phase 2.7/2.8 Refinements Synchronized (`REF-01`–`REF-13`)

Before Phase 3 coding begins, the blueprint incorporates thirteen operational, behavioral, policy, and transport-engineering upgrades discovered during pre-development review:
1. **`REF-01` Multi-Entry Pre-Choke & Landmark Routing:** Short URLs (`?hub=ZONE-SIT`), pre-choke signal/shopkeeper QR distribution, plus `landmark_cue`, `entrance_photo_url`, and 2–3 bay/lighting photos (`lane_photo_urls`) on parking cards.
2. **`REF-02` Incentive-Aligned Shopkeeper & Attendant Model:** Main-street shopkeepers are passive QR/link hosts; side-lane shopkeepers get landmark attribution + 1-tap `FULL/Blocked` "Overflow Brake" via counter sticker or WhatsApp deep-link; paid-lot attendants issue digital ₹5/₹10 passes that auto-log `CHECK_IN`.
3. **`REF-03` Selfish Driver Utility & Instant Reroute (`localStorage`, zero PII):** Tapping *"I Parked Here (+1)"* unlocks **Saved-Spot Pin + Walk-Back Compass**, **2-Hr NMC Slab Timer** (1h 45m alert), and **Official NMC Rate Shield Card**. Returning after navigation shows **`[Full / Blocked — Show #2 Lane]`** for 1-tap instant reroute + occupancy/blockage signal.
4. **`REF-04` 2-Report Auto-Quarantine Circuit Breaker:** `>= 2` independent `Blocked_Encroached` / `Unsafe_Dark` complaints within `30 minutes` (or `1` verified shopkeeper/verifier block flag) automatically set `temporarily_blocked_until = NOW() + 2 hours`, hiding the lane from top recommendations immediately.
5. **`REF-05` Time-of-Day & Footprint Suitability Windows:** Support `max_vehicle_footprint` (`2W_Only`, `Compact_4W_Hatchback`, `All_4W_Incl_SUV`) and `operating_hours_rules` JSON/schedule metadata (`CurbLR` / OMF CDS pattern) so narrow lanes flag SUV restrictions and lanes wide enough for 4W by day can switch to `2W-only` during evening market spillovers.
6. **`REF-06` Passive Exit Prompt + Time/POI Fallback:** Optional client-side geofence exit prompt (`SharkPark` salted SHA-256 pattern) for forgotten departures, plus *"Typical for this hour"* (`Estimated Data`) fallback on stale lanes once `>= 14 days` of real pilot observations exist.
7. **`REF-07` `SFpark` 60–80% Healthy Curb Target:** Module 4 benchmarks pre/post main-street kerbside relief against a 60%–80% healthy occupancy band rather than unrealistic 0% kerbside usage.
8. **`REF-08` OSM Rapid Mapping (`StreetComplete` / `parking-lanes`):** Field surveys can use `StreetComplete` (OSM Street Parking Overlay) alongside `SideLane_Nagpur_Tomorrow_Survey_Final_Sheet.xlsx`.
9. **`REF-09` Dynamic Flex Zones & Side-Lane Mouth PUDO (`NACTO / ITE`):** Support `curb_use_mode` (`PARKING`, `EXPRESS_15M`, `PUDO_DROP_OFF`, `LOADING_BAY`, `FLEX_ZONE`) and time-scheduled role switching inside `operating_hours_rules` (e.g., morning shop loading, daytime parking, evening 2W + 5-min PUDO at the first 15–20 m side-lane mouth to stop main-street double-parking shockwaves).
10. **`REF-10` Informal Attendant Formalization & ITE MOEs (`ITDP / UITP`):** Onboard existing informal attendants via scoped `Parking_Attendant` digital ₹5/₹10 pass accounts, and track `double_parked_delta_pct`, `avg_dwell_minutes`, and `slot_turnover_rate` in `analytics.py`.
11. **`REF-11` Day-1 Dual-Track Supply (`Owner_Authorized_Micro_Lot`):** Run semi-authorized private/shop/clinic/office evening compound tie-ups (with owner consent `chk_owner_auth_requires_consent`, fixed ₹10–₹20/short-stay direct UPI/cash rates, and active watchman/shop surveillance) alongside public NMC side lanes from Day 1 so launch is never blocked by municipal paperwork delays.
12. **`REF-12` Watchman Incentive & 15-Min Express Bay (`Airparking` / China `限时停车位`):** Provision Track-B `Parking_Attendant` accounts directly for compound **watchmen / security guards** (per-vehicle revenue share + timestamped pass slip), and render a **12-min countdown warning** on `EXPRESS_15M` quick-stop bays (medicine/parcel runs) to maximize daily slot turnover.
13. **`REF-13` Policy Anchors & Completed Figma Design System:** Adds **Maharashtra Proof of Parking**, **IITB NPTEL `581_Parking`**, **GBNRTC SEMA (`Aapli Bus`/Metro feeder relief)**, and external benchmarks (**Arup, PNNL, Parksy, Cleverciti, Taipei PMDO, `techzeero`**) strictly for statutory & zero-hardware defense, plus links the **`17`-frame interactive Figma Prototype** (`gm3rZTilnTIdP4446eNaKA`).

---

## 1. Canonical Data & Specification Index (Ingest ONLY These Files)

| Layer | Canonical Artifact (v2.1 / v2.2 / `_v2`) | Superseded (Do NOT Use) |
| :--- | :--- | :--- |
| **UI/UX & Prototype** | `SideLane_Nagpur_UI_UX_Simulation_Blueprint.md`, `ui_ux/ui_01..ui_09.jpg`, Figma `gm3rZTilnTIdP4446eNaKA` (`17` frames) | Ad-hoc wireframe sketches |
| **Product & SRS** | `SideLane_Nagpur_PRD_v2.1.md` (v2.2), `SideLane_Nagpur_SRS_v2.1.docx` | `PRD v1/v2.0`, `SRS v1/v2.0` |
| **Database DDL** | `PostgreSQL_Schema_v2.1.sql` (18 tables, 9 ENUMs, PostGIS + Phase 2.7 fields) | `PostgreSQL_Schema.sql` |
| **Migrations** | `Database_Migration_Plan.md` (`001`–`007`) + `Migration_008_SideLane_Sync.sql` | N/A |
| **API Contract** | `OpenAPI_Specification_v1.1.yaml` (15 paths, 11+ schemas) | `OpenAPI_Specification.yaml` |
| **Data Dictionary & RTM** | `Master_Data_Dictionary_v2.1.xlsx`, `Requirements_Traceability_Matrix_v2.1.xlsx` | `v1` / `v2` |
| **Backlog & QA Plan** | `SideLane_Nagpur_Phase3_Implementation_Backlog_v2.1.xlsx`, `Testing_and_Deployment_Plan_v2.1.docx` | `v1` / Phase 2.5 backlog |
| **Zones & Locations Seed** | `Nagpur_Parking_Zones_v2.csv` (6 zones), `Nagpur_Parking_Master_v2.csv` (18 rows) | `v1` CSVs |
| **Tariffs & Traffic** | `Nagpur_Parking_Tariffs_v2.csv` (16 rows), `Nagpur_Traffic_Data_v2.csv` (34 rows; 837 vs 838 ECS preserved) | `v1` CSVs |
| **Occupancy & Trust Math** | `Occupancy_Engine_Specification.docx` + `Trust_and_Recommendation_Algorithms.docx` | `Occupancy_Data_Schema.xlsx` |
| **GeoJSON & Field Survey** | `Geographic_Data_Specification_v2.xlsx` + `SideLane_Nagpur_Tomorrow_Survey_Final_Sheet.xlsx` | `Geographic_Data_Specification.xlsx` |

> **Comparative Testing Isolation Rule:** Old Panvel, Vashi, Vasai, and Jogeshwari records may be used ONLY in a separate local comparative test fixture and MUST NEVER be imported into `parking_locations` or Nagpur analytics.

---

## 2. Locked Technology Stack (`TDR-001`)

- **Frontend:** React 18 + Vite + TypeScript + Tailwind CSS (PWA, `<500 KB` gzipped initial bundle) + `react-leaflet` / `leaflet` (~42 KB) + OpenStreetMap raster tiles + `i18next` (`en`, `mr`, `hi`); hosted on Vercel or Cloudflare Pages (Free) with 1-yr free GitHub Student Pack `.tech`/`.app`/`.me` short QR domain.
- **Backend:** Python 3.12 + FastAPI + Uvicorn + Pydantic v2 + SQLAlchemy 2.0 (async) / `asyncpg` + GeoAlchemy2 + NumPy/Pandas; hosted on Heroku (GitHub Student Pack `$13/mo` credits — zero cold start) or Azure (`$100` Student credit).
- **Database:** PostgreSQL 15 + PostGIS 3.x (hosted on Supabase or Neon free tier — fastest setup, or Azure Database for PostgreSQL; local Docker `postgis/postgis:15-3.4` for offline/Metro Buildathon demos).
- **Real-Time:** FastAPI WebSocket (`/ws/occupancy/{zone_id}`) with automatic 30-second REST polling fallback.
- **Testing:** `pytest` + `httpx` (backend + `TC-01`..`TC-12` + circuit breaker tests) and `Vitest` + React Testing Library + Playwright mobile viewport smoke test.
- **MIT / Open-Source Reference Patterns:** `PriyanshBordia/Spatial-Data-using-FastAPI`, `grillazz/fastapi-postgis`, `chenguoniuba-jpg/smart-parking-management`, `SharkPark-App/SharkPark` (salted SHA-256 geofence events), `streetcomplete/StreetComplete` & `zlant/parking-lanes` (OSM field mapping/curb rendering), and `curblr/curblr-spec` (time-window curb rules).

---

## 3. Repository Structure & Environment Variables

```text
sidelane-nagpur/
├── docker-compose.yml              # Local Postgres/PostGIS + FastAPI + Vite dev (Metro Buildathon offline)
├── .env.example                    # Environment template (see Section 3.1)
├── data/
│   ├── seeds_v2/                   # Copy canonical *_v2.csv files here
│   └── seed_loader.py              # Idempotent loader (skips placeholder_flag=TRUE; handles nullable entrance cols)
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI app, CORS, WebSocket manager, /health
│   │   ├── config.py               # Pydantic settings + proposed engine & circuit-breaker constants
│   │   ├── db/
│   │   │   ├── session.py          # Async SQLAlchemy engine
│   │   │   └── migrations/         # 001..007 + 008 (Migration_008_SideLane_Sync.sql)
│   │   ├── models/                 # ORM models matching all 18 tables in PostgreSQL_Schema_v2.1.sql
│   │   ├── schemas/                # Pydantic models matching OpenAPI_Specification_v1.1.yaml
│   │   ├── services/
│   │   │   ├── occupancy_engine.py # Decay, cutoff, hysteresis, 120m TTL, null/over-cap guards, hourly prior
│   │   │   ├── trust_engine.py     # Reporter weights, 15m dedup, quorum>=2, 2-report circuit breaker
│   │   │   ├── recommender.py      # Side-lane-first ranking (400m walk, 1.3x detour, time-window & block filter)
│   │   │   └── analytics.py        # Zone utilization, QR funnel, pre/post delta (60-80% target), Rs 1,65,309/hr
│   │   └── api/v1/
│   │       ├── auth.py             # POST /auth/login, GET/POST /users
│   │       ├── parking.py          # GET /parking/nearby, /parking/{id}, POST /parking
│   │       ├── occupancy.py        # POST /occupancy/report, POST /occupancy/events (F1.6 + TTL + pass slip)
│   │       ├── verification.py     # POST /verification/{id}/audit, GET /zones
│   │       ├── complaints.py       # POST/GET /complaints (triggers circuit breaker), PATCH /complaints/{id}
│   │       └── analytics.py        # GET /analytics/zones, /impact, /export, /admin/audit-logs
│   └── tests/
│       ├── test_occupancy_engine.py # TC-01..TC-10 (incl. 120m TTL expiration)
│       ├── test_trust_recommender.py # TC-11 dedup, TC-12 side-lane ranking, circuit-breaker quarantine
│       ├── test_api_rbac.py        # 403 on cross-zone / unauth legal edits
│       └── test_geo_guards.py      # Bounding box, Remote_Screened block, placeholder rejection
└── frontend/
    ├── public/locales/             # en.json, mr.json, hi.json
    └── src/
        ├── pages/
        │   ├── DriverMapPage.tsx   # Module 1: QR/short-URL (?hub=&vehicle=), entrance photo/cue, F1.6, Reroute
        │   ├── VerifierPage.tsx    # Module 2/3: 1-tap Open/Filling/Full/Blocked + digital ₹5/₹10 pass slip
        │   ├── AdminOpsPage.tsx    # Module 3: Verification checklist + circuit-breaker/dispute queue
        │   └── NmcDashboard.tsx    # Module 4: Zone KPIs, 60-80% kerbside target, hotspots, provenance tags
        └── lib/
            ├── offlineCache.ts     # localStorage fallback for static bays, Saved-Spot Pin & 2-Hr Tariff Timer
            └── websocket.ts        # WS client with 30s REST polling fallback
```

### 3.1 Required Environment Configuration (`.env.example`)
* `DATABASE_URL` — Async PostgreSQL/PostGIS connection string
* `JWT_SIGNING_KEY` — Server-side signing key (configured via secrets manager / env)
* `JWT_EXPIRE_MINUTES` — Default `720`
* `SESSION_HASH_SALT` — Daily rotating salt for zero-PII session hashing
* `DEMO_MODE` — `true` during prototype demos (surfaces explicit `Simulated Data` badge); `false` in live pilot
* `OCCUPANCY_HALF_LIFE_MIN` — `20`
* `OCCUPANCY_STALE_CUTOFF_MIN` — `30`
* `DRIVER_CHECKIN_TTL_MIN` — `120`
* `CIRCUIT_BREAKER_WINDOW_MIN` — `30`
* `CIRCUIT_BREAKER_QUARANTINE_MIN` — `120`
* `CORS_ORIGINS` — Allowed frontend origins

---

## 4. Exact Algorithm Constants & Storage Design (Implement Verbatim)

> **Important:** Label these constants in UI/docs as **Proposed Engineering Settings** (not empirically calibrated Nagpur parameters).

### 4.1 Event Storage Boundary (`recommendation_results` vs. `entry_exit_events`)
* **`recommendation_results`** stores **only** recommendation impressions and `"Navigate to Lane Entrance"` clicks (`driver_clicked_navigate`).
* **`entry_exit_events`** is the **single source of truth** for actual parking confirmations (`CHECK_IN`), departures (`CHECK_OUT`), attendant digital pass issuances (`VERIFIER` / `SHOPKEEPER` channel), `search_time_bucket` (`<2m`, `2-5m`, `>5m`, `skipped`), `source_channel` (`QR_DRIVER`, `VERIFIER`, `SHOPKEEPER`, `ADMIN`), and `expires_at_utc` (`event_timestamp_utc + 120 minutes` for `CHECK_IN`, `NULL` for `CHECK_OUT`), linked back via nullable `recommendation_id` FK.

### 4.2 Occupancy Engine (`occupancy_engine.py`)
* **Constants:** `HALF_LIFE_MIN = 20.0`, `STALE_CUTOFF_MIN = 30.0`, `CONFIDENCE_THRESHOLD = 30.0`, `HYST_ENTER_FULL_PCT = 10.0`, `HYST_EXIT_FULL_PCT = 20.0`, `DEDUP_WINDOW_MIN = 15.0`, `CROWD_QUORUM = 2`, `DRIVER_CHECKIN_TTL_MIN = 120.0`.
* **Capacity & Validity Guards (Evaluate First):**
  1. If `verified_total_cap is None` or `verified_total_cap <= 0`: return `display_status = "Unknown"`, `estimated_free_pct = None`.
  2. Active driver check-in count includes only `CHECK_IN` rows where `expires_at_utc > NOW()` and no subsequent `CHECK_OUT` exists.
  3. `estimated_available = verified_total_cap - estimated_occupied`.
  4. If `estimated_available < 0`: return `display_status = "Invalid_OverCapacity"`, `flag_for_audit = True`.
* **Freshness Decay & Uncertainty:**
  1. `C(t) = C0 * math.exp(-math.log(2) * elapsed_min / 20.0)`
  2. `uncertainty_pct = 100.0 - C(t)`
  3. If `elapsed_min > 30.0`: return `display_status = "Unknown_Stale"` (and attach optional hourly historical prior tagged `Estimated Data` once `>= 14 days` of real Nagpur logs exist).
  4. If `C(t) < 30.0`: return `display_status = "Uncertain"`.
* **Dual-Threshold Hysteresis:**
  1. `free_pct = (estimated_available / verified_total_cap) * 100.0`
  2. If `prev_state == "Likely_Full"`: remain `"Likely_Full"` while `free_pct < 20.0`; transition to `"Limited"` when `20.0 <= free_pct < 40.0`; `"Likely_Available"` when `free_pct >= 40.0`.
  3. Otherwise: `"Likely_Available"` if `free_pct >= 40.0`, `"Limited"` if `10.0 <= free_pct < 40.0`, `"Likely_Full"` if `free_pct < 10.0`.

### 4.3 Trust, Circuit Breaker & Side-Lane-First Recommender (`trust_engine.py` & `recommender.py`)
* **Reporter Base Reliability Weights:** `Authorized_Verifier = 1.00`, `Parking_Attendant = 0.90`, `Shopkeeper = 0.85`, `Resident = 0.70`, `Crowd_Driver = 0.50`.
* **Anti-Abuse:** Hash driver session token + daily rotating salt via SHA-256 (`session_hash`). Reject/merge duplicate `(session_hash, parking_id)` occupancy submissions within `15 minutes` (`429`).
* **2-Report Auto-Quarantine Circuit Breaker:** When `POST /complaints` receives `Blocked_Encroached` or `Unsafe_Dark`, count distinct `session_hash` submissions on that `parking_id` within `30 minutes`. If count `>= 2` (or `1` authenticated `Shopkeeper`/`Verifier`/`Admin` block report), set `temporarily_blocked_until = NOW() + 120 minutes` and broadcast WebSocket update.
* **Side-Lane-First Ranking:** Filter to `placeholder_flag = FALSE`, `verification_status NOT IN ('Unverified_Candidate', 'Remote_Screened')`, `legal_status IN ('NMC_Authorized', 'Source_Supported_Legal', 'Owner_Authorized_Micro_Lot')`, `(temporarily_blocked_until IS NULL OR temporarily_blocked_until <= NOW())`, active time-of-day suitability window (`operating_hours_rules`), and matching `vehicle_type`. Compute `walking_distance_m = haversine_m * 1.3` (1.3x pedestrian detour factor) and `walk_back_minutes = walking_distance_m / 72.0` (`1.2 m/s` = `72 m/min`). Rank verified `On_Street_Side_Lane` and `Owner_Authorized_Micro_Lot` bays within `400 m` ahead of `Off_Street_*` overflow, then sort by:
  `Score = 0.35 * DistanceScore + 0.25 * ConfidenceWeightedAvail + 0.25 * LegalTrustScore + 0.15 * TariffScore + SideLaneBonus`.

---

## 5. Hackathon Execution Sequence & Test Gates

1. **Step 1 — Database & Migration 008:** Run `PostgreSQL_Schema_v2.1.sql` (or `001`–`007` + `Migration_008_SideLane_Sync.sql`) on Docker PostGIS; run `seed_loader.py` against `*_v2.csv`; verify `18` tables, `0` placeholder rows, and `0` `Remote_Screened` rows with `NMC_Authorized`.
2. **Step 2 — Engines & Unit Tests (`TC-01`..`TC-12` + Circuit Breaker):** Implement `occupancy_engine.py`, `trust_engine.py`, `recommender.py`; pass all unit tests including 2-report quarantine expiry.
3. **Step 3 — FastAPI Endpoints & WebSocket:** Implement all 15 `OpenAPI_Specification_v1.1.yaml` paths + `/ws/occupancy/{zone_id}` + `test_api_rbac.py` + `test_geo_guards.py`.
4. **Step 4 — React + Leaflet PWA:** Build Driver Discovery (`?hub=ZONE-SIT&vehicle=VEH-2W`, entrance photo & landmark cue), F1.6 Selfish-Utility Loop (Saved-Spot Pin + 2-Hr Tariff Timer + Rate Shield + `[Full/Blocked -> #2 Reroute]`), 1-Tap Verifier/Attendant Slip PWA, Admin Checklist, and NMC Impact Dashboard (`60–80%` target band + provenance tags).
5. **Step 5 — Field Survey Ingestion & Demo Resilience:** Ingest verified coordinates, entrance photos, and landmark cues from `SideLane_Nagpur_Tomorrow_Survey_Final_Sheet.xlsx` (or `StreetComplete` OSM export); maintain `DEMO_MODE=true` fallback and local Docker Compose for the 25 Dec Metro Buildathon, and `DEMO_MODE=false` for real pilot runs.
