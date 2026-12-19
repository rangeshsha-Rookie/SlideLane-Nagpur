# OMF CDS Mapping & Data Dictionary

SideLane Nagpur aligns its data model and telemetry with the **Open Mobility Foundation (OMF) Curb Data Specification (`CDS`)** across three modular layers: **Curbs**, **Events**, and **Metrics**.

---

## 1. OMF CDS Alignment

| OMF CDS Module | CDS Concept | SideLane Nagpur Equivalent | API / Table |
| :--- | :--- | :--- | :--- |
| **Curbs API** | Curb Zones, Spaces & Policies | Verified side lanes, Track-B compounds, `curb_use_mode`, `operating_hours_rules`, `max_vehicle_footprint`, official tariffs | `parking_locations`, `GET /api/v1/parking/nearby` |
| **Events API** | Curb Activity & Enforcement | Driver `CHECK_IN` / `EXIT`, Shopkeeper Overflow Brake, Watchman Digital Pass, 2-report complaints | `entry_exit_events`, `occupancy_reports`, `complaints`, `POST /api/v1/occupancy/events` |
| **Metrics API** | Utilization, Turnover & Dwell | `60–80%` SFPark healthy kerb band, kerb metres freed, hourly utilization, CSV & GIS exports | `GET /api/v1/analytics/impact`, `/zones`, `/gis`, `/export` |

---

## 2. Core Domain ENUMs

| ENUM | Values | Usage |
| :--- | :--- | :--- |
| `verification_status` | `Field_Verified`, `Remote_Screened`, `Unverified_Candidate` | Controls public visibility (`Remote_Screened` & `Unverified_Candidate` hidden when `DEMO_MODE=false`) |
| `curb_use_mode` | `PARKING`, `FLEX_ZONE`, `EXPRESS_15M`, `PUDO_DROP_OFF`, `LOADING_BAY` | Determines time-of-day curb rules (e.g., morning loading → evening 2W) |
| `max_vehicle_footprint` | `2W_Only`, `Compact_4W_Hatchback`, `All_4W_Incl_SUV` | Prevents wide SUVs from being routed into `3.7 m`–`4.5 m` alleys |
| `occupancy_state` | `Available`, `Filling`, `Likely_Full`, `Unknown_Stale`, `Quarantined` | Computed by `occupancy_engine.py` with `20m` decay & hysteresis |
| `complaint_category` | `Blocked_Encroached`, `Unsafe_Dark`, `Unauthorized_Fee`, `Wrong_Signage` | Feeds the 2-report (`30m`) Auto-Quarantine Circuit Breaker |
| `staff_role` | `shopkeeper`, `watchman`, `verifier`, `admin` | Enforces JWT RBAC across portals |

---

## 3. Core PostgreSQL + PostGIS Tables (`18` Total)

- **`parking_locations`:** Canonical side lanes & Track-B compounds with `GEOMETRY(Point, 4326)` entrance coordinates, GIST spatial index, `usable_width_m`, `street_lit`, `total_physical_capacity`, and `temporarily_blocked_until`.
- **`occupancy_reports`:** Weighted status updates from shopkeepers, watchmen, and verifiers.
- **`entry_exit_events`:** `120m` TTL driver check-ins and Watchman digital passes (`pass_issued_inr`).
- **`complaints`:** Citizen/staff issue reports triggering `2h` auto-quarantine.
- **`partner_requests`:** Self-service Shopkeeper/Watchman onboarding queue awaiting Admin approval + temporary PIN.
- **`audit_logs`:** Immutable operational log of every lane insertion, audit decision, quarantine override, and user creation.
