# Implementation Plan: SideLane Nagpur PostgreSQL / PostGIS Persistence

**Date:** 2026-12-15 | **Specs:** `PostgreSQL_Schema_v2.1.sql`, `Migration_008_SideLane_Sync.sql`, `Database_Migration_Plan.md`

---

## 1. Planned Database Architecture (What Was Planned)

Target engine: **PostgreSQL 15+ with PostGIS 3.x & `pgcrypto`**, organized into **18 tables**, **9 ENUM types**, `GIST` spatial indexes, `CHECK` constraints, and immutable `audit_logs` triggers:

1. **Core Reference & RBAC (`002`):**
   - `parking_zones` (`ZONE-SIT`, `ZONE-DHA`, `ZONE-SAD`)
   - `vehicle_categories` (`VEH-2W`, `VEH-4W`, `VEH-CYC` with IRC PCU/ECS factors)
   - `user_accounts` (role- & zone-scoped Shopkeeper, Watchman, Verifier, Admin, NMC accounts)
2. **Spatial & Legal Parking Master (`003` + `Migration 008`):**
   - `parking_locations` (centroid + `entrance_latitude`/`entrance_longitude` + `entrance_geom` PostGIS `GIST` index, Nagpur bounding-box `CHECK` `lat 21.05..21.25, lon 78.95..79.20`, `chk_no_placeholder_live`, `chk_nmc_auth_requires_coords`, `chk_owner_auth_requires_consent`, `temporarily_blocked_until`, `max_vehicle_footprint`, `curb_use_mode`, `operating_hours_rules`)
   - `parking_capacity`, `parking_tariffs`, `geographic_boundaries`, `road_networks`
3. **Live Occupancy, Events & Trust (`004` + `Migration 008`):**
   - `occupancy_reports` (with 15-min salted `session_hash` deduplication index) & `occupancy_history`
   - `entry_exit_events` (zero-PII check-ins/outs with `120-min` `expires_at_utc` TTL, `search_time_bucket`, `pass_issued_inr`)
   - `verification_records`, `complaints` (`idx_complaints_circuit_breaker` 2-report quarantine), `recommendation_results`
4. **Analytics & Immutable Audit (`005`):**
   - `traffic_observations`, `parking_demand`, `prediction_results`
   - `audit_logs` (immutable `AFTER INSERT OR UPDATE OR DELETE` trigger `fn_write_audit_log()`)

---

## 2. Technical Context for Wiring FastAPI -> PostGIS (Phase 0 & 1)

- **Driver & ORM:** `SQLAlchemy 2.0` (`create_async_engine`, `async_sessionmaker[AsyncSession]`) + `asyncpg` (verified via Context7 `/sqlalchemy/sqlalchemy`).
- **Existing Foundation:** [session.py](file:///e:/Downloads/project/sidelane-nagpur/backend/app/db/session.py) & [pg_seed.py](file:///e:/Downloads/project/sidelane-nagpur/backend/app/db/pg_seed.py) already normalize `DATABASE_URL` and run `PostgreSQL_Schema_v2.1.sql` + `Migration_008_SideLane_Sync.sql`.
- **Dual-Mode Strategy (Zero-Regression):**
  - When `DATABASE_URL` is reachable (Docker PostGIS via `docker compose up -d db`), FastAPI routers read/write to PostgreSQL via `AsyncSession` (`Depends(get_db)`).
  - When running offline unit tests (`pytest`) or `DEMO_MODE` without Postgres, fall back cleanly to `InMemoryStore` (`store.py`).

---

## 3. Ordered Implementation Steps

1. **Repository Layer (`backend/app/db/repository.py`):** Create async repository functions (`list_nearby_locations`, `insert_occupancy_report`, `insert_entry_exit_event`, `create_or_update_complaint`, `audit_location_db`, `create_staff_user_db`, `list_audit_logs_db`) using parameterized SQL / SQLAlchemy Core against the 18 tables.
2. **Startup & Health Check (`backend/app/main.py`):** Probe `SELECT 1` on startup; if reachable, run `apply_migrations_and_seed(demo_mode=settings.DEMO_MODE)` and set `app.state.db_enabled = True`.
3. **Router Cutover:** Wire `occupancy.py`, `complaints.py`, `verification.py`, `auth.py`, `analytics.py`, and `recommender.py` to use `repository.py` when `db_enabled` is true.
4. **Integration Verification:** Start `docker compose up -d db`, verify persistence across FastAPI restarts (`CHECK_IN`, Watchman pass, complaint, and `audit_logs` survive restart), and run `pytest -v`.
