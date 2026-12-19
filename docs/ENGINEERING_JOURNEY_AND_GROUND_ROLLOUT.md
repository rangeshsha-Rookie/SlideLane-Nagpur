# Engineering Journey, Dataset Verification & Phased Ground Rollout

> **Why this document exists:** Evaluators, hackathon judges, and Nagpur Municipal Corporation (NMC) officials need to see *how* and *why* SideLane Nagpur was engineered beyond a hackathon UI—covering data provenance, field-verification safeguards, scenario-driven iterations, and the phased path to citywide deployment.

---

## 1. Ground Origin: Why We Rejected Hardware-First Smart Parking

Most smart-parking prototypes fail in Tier-1/Tier-2 Indian commercial corridors because they start with **hardware** (ultrasonic/magnetic ground sensors, ESP8266 nodes, or boom barriers) and **mandatory app installs**:

1. **CAPEX & Maintenance Reality:** Ground sensors get paved over during road resurfacing, damaged by monsoon waterlogging, or vandalized—and require municipal tenders before a single bay goes live.
2. **"2-Minute Friction" Psychology:** A Sitabuldi or Dharampeth rider stopping for 10 minutes to pick up medicine or a parcel will **never** download a 40 MB app, pass OTP, and walk 250 m. They park on the main road instead.
3. **Trust & Overcharging ("Vasooli") Failure:** Sending drivers into unverified alleys risks resident disputes, dark/unsafe lanes, or informal ₹30–₹50 overcharging.

**SideLane Nagpur's Core Thesis:** Start with **₹0 street hardware**, **zero app install (QR → Web PWA)**, **human-in-the-loop supply** (shopkeeper overflow brake + Track-B compound watchmen), and **strict field-audit gating** before any lane is shown to the public.

---

## 2. Dataset Gathering, Verification & Data-Integrity Pipeline

Instead of inventing synthetic coordinates, our dataset pipeline separates **research benchmarks**, **remote screening**, and **field-verified ground truth**:

| Stage | Source / File | Purpose & Integrity Rule |
| :--- | :--- | :--- |
| **1. Civic & Traffic Benchmarks** | [`Nagpur_Parking_Zones_v2.csv`](../data/seeds_v2/Nagpur_Parking_Zones_v2.csv) · [`Nagpur_Traffic_Data_v2.csv`](../data/seeds_v2/Nagpur_Traffic_Data_v2.csv) | Anchors Sitabuldi (`V/C = 1.265`, `₹1,65,309/hr` loss, `>22,300` cases/yr), Dharampeth (`~1,500` 2W + `230` 4W peak), and Sadar (`66` ECS Mount Rd; RITES Draft CMP Table 2.34 `837` printed vs `838` computed ECS conflict explicitly preserved). |
| **2. Remote Screening (Staging)** | [`SideLane_Nagpur_Top80_Remote_Screened_Staging.csv`](../data/seeds_v2/SideLane_Nagpur_Top80_Remote_Screened_Staging.csv) | Screens candidate side lanes via satellite/street-view checks for approximate width, proximity (`<=400m`), and approach geometry. **Never trusted blindly** for public routing without audit status. |
| **3. Master Seed & Tariffs** | [`Nagpur_Parking_Master_v2.csv`](../data/seeds_v2/Nagpur_Parking_Master_v2.csv) · [`Nagpur_Parking_Tariffs_v2.csv`](../data/seeds_v2/Nagpur_Parking_Tariffs_v2.csv) | Official NMC rate slabs (`₹5 / 2 hrs` 2W, `₹10` Track-B 4W), footprint tags (`2W_Only`, `Compact_4W_Hatchback`, `All_4W_Incl_SUV`), and operating windows. |
| **4. Field Survey Ingestion** | [`ingest_field_survey.py`](../data/ingest_field_survey.py) + `POST /api/v1/verification/parking` | Validates Nagpur bounding-box (`Geo Guard`), required entrance/side-view/lighting photos (`street_view_images/`), usable width (`>=3.7m` for compact 4W), and logs every insertion into immutable `audit_logs`. |

### Strict City & Verification Isolation
- Comparative test cities (*Old Panvel, Vashi, Vasai, Jogeshwari*) are **never mixed** into Nagpur production seeds.
- `placeholder_flag = TRUE` and `Unverified_Candidate` rows are excluded at the recommender/API boundary (`recommender.py`).

---

## 3. Scenario-Based Iterations (`v1` → `v2.2`)

Every major feature in the current deployed build (`slidelane-nagpur.rangeshsha.workers.dev`) came from solving a specific real-world edge case:

1. **Mobile Map Squeeze → 3-State Google-Maps Drawer (`1fc45a8`):**
   - *Problem:* Early mobile layouts locked the lane list open over 55% of the screen, squeezing the map into a tiny strip and overlapping layer buttons.
   - *Solution:* Built a **3-state draggable sheet** (`Minimized` `~76px` ↔ `Peek / Split` `~48%` showing map + top card ↔ `Expanded` `~78%`) with map-tap auto-collapse.
2. **Out-of-City Remote Testing Confusion (`34574c2`):**
   - *Problem:* Judges/developers opening the app outside Nagpur saw `~674 km away` mixed with local walking distances.
   - *Solution:* Clearly separated **User GPS** (`Your GPS: ~674 km away`), **Selected Destination** (`Sitabuldi / Dharampeth / Sadar`), and **Search Area** (`250m Quick / 650m Std / 1km Peak`), while computing walk times (`1.3×` detour factor) from the selected market hub when outside Nagpur.
3. **Shopkeeper vs. Watchman Role Confusion & Partner Onboarding (`72b35d0`):**
   - *Problem:* Field partners needed self-service onboarding without exposing Admin controls or static shared passwords.
   - *Solution:* Added **Partner Sign-Up** (zone + lane request → `Pending Field Audit`), Admin approval issuing a **one-time temporary PIN**, and strict role separation (`shopkeeper` sees 4-button **Overflow Brake**; `watchman` sees **Track-B Digital Pass** with live `50%` share calculation).
4. **Ghost Slots & Encroached Lanes:**
   - *Solution:* `120-minute` check-in TTL + `20-minute` exponential decay → `? Uncertain — Legal & Safe to Check` after `30 minutes` (never fabricates open slots), plus **2-report / 30-min Auto-Quarantine Circuit Breaker** (`+2h` pause + 1-tap `#2` reroute).
5. **Multilingual & Time-of-Day Curb Flexibility:**
   - *Solution:* Instant header switching (`EN` / `मराठी` / `हिं`) and IST Flex-Zone windows (`15m Express`, `5m PUDO`, `Loading / Zepto` morning bays converting to evening 2W parking).

---

## 4. Production-Grade Architecture (`asyncpg` + PostGIS + RBAC)

Unlike a stateless prototype, the backend (`backend/app/`) is wired for persistent civic operations:
- **Database:** PostgreSQL + PostGIS (`18` tables, `9` ENUMs, GIST spatial indexes, Nagpur bbox constraint, automatic seed hydration on boot via `c0aea10`).
- **Real-Time Sync:** FastAPI WebSockets (`/ws/occupancy/{zone_id}`) with `30s` REST polling fallback and offline `localStorage` cache.
- **Security & Privacy:** Zero-PII driver flow (daily salted SHA-256 `session_hash` for 15-min deduplication), JWT-authenticated RBAC for `shopkeeper`, `watchman`, `verifier`, and `admin`, plus immutable `audit_logs`.

---

## 5. Phased Ground Rollout Plan (For NMC & Traffic Police)

| Phase | Scope & Timeline | Operational Milestones | Success KPIs |
| :--- | :--- | :--- | :--- |
| **Phase 1: Controlled Pilot** | **Days 1–30** · Sitabuldi (`Modi Lanes 1–3` + `5` Track-B compounds) | Print & install A3 Pre-Choke QR Pole Boards (`100–200 m` upstream) + shop standees; onboard 10–15 verified shopkeepers & 5 compound watchmen; switch `DEMO_MODE=false` with `Field_Verified` lanes only. | `>= 60–80%` healthy kerb band (`SFpark`); `< 3s` QR-to-map load; zero overcharging disputes via Rate Shield. |
| **Phase 2: Corridor Scale-Up** | **Days 31–90** · Dharampeth (`WHC Rd`, `Central Bazaar Rd`) & Sadar (`Mount Rd`) | Ward-level NMC Traffic Police triage SLA for `Blocked_Encroached` alerts; expand IST Flex-Zones (morning Zepto/loading → evening 2W); weekly CSV impact audits. | Measurable reduction in main-road double-parking & peak-hour carriageway speed recovery. |
| **Phase 3: Citywide & Open Curb** | **Months 4+** · All `51` Nagpur Zones | Publish OMF **Curb Data Specification (`CDS`)** feed for navigation partners & Maha-Metro `Aapli Bus` feeder integration; deploy low-cost camera/loop validation *only* on top-10% chronic choke points. | Citywide open curb registry replacing ad-hoc paper surveys. |
