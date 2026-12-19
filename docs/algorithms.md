# Engines & Trust Rules

SideLane Nagpur avoids fabricating fake "open slot" counts. Every occupancy number, warning badge, and lane ranking follows deterministic, auditable rules in `backend/app/services/`.

---

## 1. Zero-Hardware Occupancy Engine (`occupancy_engine.py`)

- **Capacity Guard:**
  - `estimated_available = verified_total_cap - estimated_occupied`
  - `NULL` or `0` capacity returns `Unknown`; negative availability returns `Invalid_OverCapacity` and raises an audit flag.
- **Exponential Freshness Decay:**
  - `HALF_LIFE_MIN = 20.0` minutes
  - Confidence floor: `30.0%`
  - Stale cutoff: `STALE_CUTOFF_MIN = 30.0` minutes → transitions status to **`Unknown_Stale`** (*"Availability Uncertain — Legal & Safe to Check"*), optionally displaying a `>=14d` hourly baseline explicitly tagged **`Estimated Data`**.
- **Dual-Threshold Hysteresis:**
  - Triggers `Likely_Full` when free percentage drops below `10.0%`.
  - Holds `Likely_Full` until free percentage recovers to `>= 20.0%`, preventing rapid UI flickering.
- **Auto-Expiry (`120m` TTL):**
  - Driver `CHECK_IN` signals automatically expire after `120 minutes` (or `15 minutes` for `EXPRESS_15M` bays) to eliminate ghost occupancy.

---

## 2. Weighted Trust & Anti-Spam (`trust_engine.py`)

Signals are weighted by reporter reliability:

| Reporter Role | Trust Weight | Quorum / Notes |
| :--- | :---: | :--- |
| `Authorized_Verifier` | `1.00` | Immediate effect |
| `Parking_Attendant` (Watchman) | `0.90` | Pass issuance logs real-time `CHECK_IN` |
| `Shopkeeper` | `0.85` | Immediate Overflow Brake (`OPEN`/`FILLING`/`FULL`/`BLOCKED`) |
| `Resident` | `0.70` | Verified local resident |
| `Crowd_Driver` | `0.50` | Requires `quorum >= 2` for state shifts |

- **15-Minute Deduplication:** Daily salted SHA-256 `session_hash` prevents repeat submissions for the same `(session_hash, parking_id)` within `15 minutes` (`HTTP 429`).
- **2-Report Auto-Quarantine Circuit Breaker:** `>= 2` distinct `Blocked_Encroached` or `Unsafe_Dark` complaints within `30 minutes` (or `1` authenticated verifier/shopkeeper block flag) sets `temporarily_blocked_until = NOW() + 120m` and activates 1-tap `#2` reroute.

---

## 3. Side-Lane-First Recommender (`recommender.py`)

- **Hard Exclusions:** Filters out `placeholder_flag = TRUE`, active `temporarily_blocked_until`, incompatible `max_vehicle_footprint` (`2W_Only` vs. `Compact_4W_Hatchback`), and disallowed `operating_hours_rules` (e.g., morning `Loading / Zepto` vs. evening `2W` parking).
- **Pedestrian Walk-Back Model:** Uses a **`1.3×` urban detour factor**:
  $$\text{walk\_back\_minutes} = \frac{\text{haversine\_m} \times 1.3}{72.0}$$
  assuming `1.2 m/s` (`72 m/min`) walking speed.
- **Side-Lane Priority:** Verified side lanes and Day-1 Track-B compounds within `400 m` rank ahead of `Off_Street_*` multi-level overflow lots.
