# SideLane Nagpur — Database Migration Plan (v2.1 — Phase 2.6 Synchronized)

**Document Version:** v2.1 (Synchronized with `PostgreSQL_Schema_v2.1.sql`, `Migration_008_SideLane_Sync.sql`, `PRD v2.1`, and `SRS v2.1`)  
**Target Database:** PostgreSQL 15+ with PostGIS 3.x (`pgcrypto` enabled)  
**Design Boundary:** Implementation specification only — never populate verified municipal tables with simulated demo records.

---

## 1. Initialization Paths (Fresh Provisioning vs. Incremental Upgrade)

1. **Fresh Database Provisioning (Recommended for Phase 3):** Execute `PostgreSQL_Schema_v2.1.sql` directly. It creates all **18 tables**, **9 ENUM types**, `GIST` spatial indexes, `CHECK` constraints (including `Remote_Screened` and `entrance_geom` guards), and `fn_write_audit_log()` triggers in a single atomic pass, then proceed directly to Seed Steps `006` and `007`.
2. **Incremental Upgrade (Existing v1.0 Databases):** Execute Migrations `001` through `007` in strict dependency order, followed by **`Migration_008_SideLane_Sync.sql`** (`CHG-01`–`CHG-05`).

---

## 2. Ordered Migration Sequence (`001`–`008`)

| Migration ID | Target Objects | Dependencies | Purpose & Key Constraints |
| :--- | :--- | :--- | :--- |
| **`001_extensions_and_enums.sql`** | `postgis`, `pgcrypto`, 9 ENUM types | PostgreSQL 15+ | Creates spatial/crypto extensions and `data_classification_enum`, `zone_category_enum`, `parking_type_enum`, `legal_status_enum`, `verification_status_enum`, `user_role_enum`, `reporter_type_enum`, `occupancy_state_enum`, `complaint_status_enum`. |
| **`002_core_reference_tables.sql`** | `parking_zones`, `vehicle_categories`, `user_accounts` | `001` | Creates zone master (`ZONE-SIT`, `ZONE-DHA`, `ZONE-SAD`, etc.), IRC PCU/ECS factors (`VEH-2W`, `VEH-4W`, `VEH-CYC`), and RBAC accounts with `reliability_score`. |
| **`003_parking_and_geo_tables.sql`** | `parking_locations`, `parking_capacity`, `parking_tariffs`, `geographic_boundaries`, `road_networks` | `002` | Creates location master with `chk_parking_id_format` (`^NGP-(CAND-)?[A-Z]{3,4}-[0-9]{2,3}$`), Nagpur bounding-box `CHECK` (`lat 21.05..21.25`, `lon 78.95..79.20`), `chk_no_placeholder_live`, decoupled legal/verification checks, and PostGIS `GIST` indexes. |
| **`004_occupancy_and_ops_tables.sql`** | `occupancy_reports`, `occupancy_history`, `entry_exit_events`, `verification_records`, `complaints`, `recommendation_results` | `003` | Creates time-decayed occupancy tables, 15-min `session_hash` deduplication index, verification audit table, complaints, and recommendation impression/click log. |
| **`005_analytics_and_audit_triggers.sql`** | `traffic_observations`, `parking_demand`, `prediction_results`, `audit_logs`, `fn_write_audit_log()` | `004` | Creates historical/benchmark analytics tables, future-scope prediction table, and immutable `AFTER INSERT OR UPDATE OR DELETE` audit triggers on `parking_locations` and `parking_capacity`. |
| **`006_seed_verified_and_historical.sql`** | `parking_zones`, `vehicle_categories`, `parking_locations`, `parking_capacity`, `parking_tariffs`, `traffic_observations` | `005` (or `v2.1` schema) | Idempotently loads canonical `_v2` CSVs (`Nagpur_Parking_Zones_v2.csv`, `Nagpur_Parking_Master_v2.csv`, `Nagpur_Parking_Tariffs_v2.csv`, `Nagpur_Traffic_Data_v2.csv`). Quarantines `placeholder_flag = TRUE` rows (`0` inserted), leaves missing coordinates/capacities as `NULL`, and preserves the RITES `837` vs. `838` ECS conflict. |
| **`007_seed_simulated_demo_isolated.sql`** | `occupancy_reports`, `occupancy_history`, `entry_exit_events` | `006` | **Dev/Demo Only (`DEMO_MODE=true`):** Seeds clearly tagged `Simulated Data` rows from `Occupancy_Data_Schema_v2.xlsx`. Must **never** run in production municipal deployments. |
| **`008_sidelane_sync.sql`** (`Migration_008_SideLane_Sync.sql`) | `verification_status_enum`, `legal_status_enum`, `parking_locations`, `entry_exit_events`, `complaints`, `recommendation_results` | `005` | Applies Phase 2.4–2.7 `CHG-01`–`CHG-05` & `REF-01/04/05/11`: adds `Remote_Screened` and `Owner_Authorized_Micro_Lot` enum values; adds `entrance_latitude`, `entrance_longitude`, `entrance_geom`, `main_street_anchor`, `drive_diversion_distance_m`, `walk_back_minutes`, `landmark_cue`, `entrance_photo_url`, `lane_photo_urls`, `max_vehicle_footprint`, `curb_use_mode`, `operating_hours_rules`, `temporarily_blocked_until` + GIST index; tightens `chk_nmc_auth_requires_coords` and adds `chk_owner_auth_requires_consent`; adds `search_time_bucket`, `expires_at_utc` (120-min TTL), `source_channel`, and `recommendation_id` FK to `entry_exit_events`; adds `chk_complaint_cat` & `idx_complaints_circuit_breaker`. |

---

## 3. Data Provenance & Isolation Rules

1. **Verified vs. Simulated Separation:** Seed Step `006` loads only `Verified Actual Data`, `Historical Data`, `Estimated Data`, and `Unknown Data` (`NULL` GPS/capacity). Seed Step `007` is gated behind `DEMO_MODE=true` and writes `data_classification = 'Simulated Data'` so Module 4 analytics can filter or badge it cleanly.
2. **Comparative Testing Isolation:** Observations from Old Panvel, Vashi, Vasai, and Jogeshwari must never be inserted into `parking_locations` or `traffic_observations` in the Nagpur database.
3. **Placeholder Blocking:** `chk_no_placeholder_live` and `chk_geo_no_placeholder` reject any row with `placeholder_flag = TRUE` or `import_blocked = TRUE` at the database engine level.

---

## 4. Rollback & Recovery Considerations

* **Transactional DDL:** Wrap each migration (`001`–`008`) in `BEGIN; ... COMMIT;` so any constraint or syntax failure rolls back cleanly without partial schema drift.
* **Migration 008 Rollback:** Because `ALTER TYPE ... ADD VALUE 'Remote_Screened'` cannot be removed in PostgreSQL without recreating the enum, run `pg_dump -Fc` before applying `Migration_008_SideLane_Sync.sql` on an existing instance. Column additions (`entrance_latitude`, `search_time_bucket`, `expires_at_utc`, etc.) are non-destructive and reversible via `ALTER TABLE ... DROP COLUMN IF EXISTS`.
* **Metro Buildathon Offline Fallback:** Maintain a local Docker Compose `postgis/postgis:15-3.4` volume snapshot pre-loaded with `PostgreSQL_Schema_v2.1.sql` + `006` + `007` for offline train demonstrations.
