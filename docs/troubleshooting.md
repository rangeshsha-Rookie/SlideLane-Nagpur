# Troubleshooting & Edge-Case Behavior

This guide documents how **SideLane Nagpur** handles real-world connectivity, GPS, and field-operations edge cases.

---

## 1. Out-of-City GPS (`Your GPS: ~674 km away`)

- **Behavior:** If a user opens the app outside Nagpur's bounding box, the UI displays their approximate distance (`Your GPS: ~674 km away`) in a separate pill while keeping **Selected Destination** (`Sitabuldi`, `Dharampeth`, `Sadar`) and **Search Area** (`250m`/`650m`/`1km`) active.
- **Why:** Walking distances and `1.3×` detour times are computed from the selected market hub so remote evaluators and travelers planning ahead still get accurate corridor results.

---

## 2. Offline / Poor Alley Connectivity

- **Behavior:** The Driver PWA caches recent zone results in `localStorage` (`offlineCache.ts`) and falls back from WebSocket (`/ws/occupancy/{zone_id}`) to `30s` REST polling when sockets drop.
- **What to check:** If the backend on `:8000` is unreachable locally, the Verifier/Admin pages display `Backend offline — start FastAPI on :8000`.

---

## 3. Auto-Quarantine Circuit Breaker (`2h` Pause)

- **Trigger:** `>= 2` distinct `Blocked_Encroached` or `Unsafe_Dark` complaints within `30 minutes` (or `1` authenticated verifier/shopkeeper block flag).
- **Effect:** Sets `temporarily_blocked_until = NOW() + 120m`, excludes the lane from recommendations, and highlights `#2` reroute.
- **Recovery:** Expires automatically after `2 hours`, or can be cleared early by an authorized `admin`/`verifier` in **Circuit-Breaker & Ops**.

---

## 4. `HTTP 429` Deduplication Errors

- **Cause:** Submitting multiple occupancy reports or complaints for the same `(session_hash, parking_id)` within `15 minutes`.
- **Resolution:** Expected anti-spam protection; wait `15 minutes` or test with a distinct lane/session.

---

## 5. Production Cutover (`DEMO_MODE=false`)

- With `DEMO_MODE=true`, `Remote_Screened` staging lanes and demo preset logins are enabled for evaluation.
- For live municipal pilots, set `DEMO_MODE=false` in environment variables so **only `Field_Verified` lanes** are served to drivers and demo preset passwords are disabled.
