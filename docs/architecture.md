# Architecture & Database

SideLane Nagpur is structured as a **4-module civic mobility stack** designed for sub-3-second mobile loading, resilient offline fallback, and strict spatial & role-based governance.

---

## 1. End-to-End Signal Architecture

```mermaid
flowchart TD
    A["Pre-Choke Pole QR / Counter Standee (?hub=ZONE-SIT)"] --> B["Driver PWA (React + Leaflet | EN / मराठी / हिं)"]
    B --> C["Side-Lane-First Recommender (<=400m)"]
    C --> D["Navigate to (entrance_lat, entrance_lon)"]
    D -->|Parked| E["I Parked Here (+1, 120m TTL) + Rate Shield"]
    D -->|Blocked| F["#2 Reroute + Complaint -> 2h Auto-Quarantine"]
    H["Shopkeeper Overflow Brake (w=0.85)"] --> I["FastAPI WebSocket /ws/occupancy/{zone_id}"]
    J["Track-B Watchman Digital Pass (w=0.90)"] --> I
    I --> B
    E & F --> K["NMC Impact GIS & Admin Ops Console"]
```

---

## 2. Core Modules

1. **Zero-PII Driver PWA (`frontend/src/pages/DriverMapPage.tsx`):**
   - 3-state Google-Maps-style mobile drawer (`Minimized ↔ Peek/Split ↔ Expanded`).
   - Out-of-city GPS guard separating **User GPS**, **Selected Destination** (`Sitabuldi`, `Dharampeth`, `Sadar`), and **Search Radius** (`250m Quick`, `650m Std`, `1km Peak`).
   - `localStorage` offline cache fallback when connectivity drops inside narrow alleys.
2. **Occupancy & Trust Engine (`backend/app/services/`):**
   - Real-time occupancy fusion across check-ins, shopkeeper brakes, watchman passes, and `>=14d` hourly priors.
   - Daily salted SHA-256 `session_hash` deduplication without storing phone numbers or license plates.
3. **Shopkeeper & Watchman Portal (`frontend/src/pages/VerifierPage.tsx`):**
   - Self-service **Partner Sign-Up** queue + Admin one-time temporary PIN issuance.
   - Role-scoped UI: Shopkeepers see the 4-button **Overflow Brake**; Watchmen see **Track-B Digital Pass** (`₹5`/`₹10`/`₹20`) with live revenue & 50% share calculation.
4. **NMC Impact & Governance Console (`NmcDashboard.tsx`, `AdminOpsPage.tsx`, `QrPosterPage.tsx`):**
   - SFPark `60–80%` healthy kerb band, Sitabuldi congestion benchmark, interactive Leaflet GIS layers, and UTF-8 CSV export.
   - Strict RBAC (`admin` / `verifier`) for field-audit approval, quarantine overrides, Geo Guard lane creation, and immutable `audit_logs`.

---

## 3. PostgreSQL + PostGIS Schema

- **18 tables** and **9 ENUMs** defined in `backend/app/db/migrations/PostgreSQL_Schema_v2.1.sql` and `Migration_008_SideLane_Sync.sql`.
- **GIST spatial indexes** on lane entrance coordinates for fast radius queries.
- **Geo Guard bounding-box validation** ensuring newly surveyed lanes fall inside Nagpur's municipal pilot coordinates.
- **`placeholder_flag` & `verification_status` gating:** Prevents `Unverified_Candidate` or `Remote_Screened` lanes from appearing in public driver results when `DEMO_MODE=false`.
