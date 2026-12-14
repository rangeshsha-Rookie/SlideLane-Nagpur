# SideLane Nagpur (v2.2) — Real-Life Simulation, User Flow & Complete UI/UX Blueprint

> [!IMPORTANT]
> **Pre-Development Gate:** This blueprint stress-tests real-world Nagpur street behaviors and failure points **before writing application code**, and locks the complete screen flows, outdoor high-contrast design system, and every actionable button across all 4 modules.
> **Policy & Standard Anchors (`REF-13`):** Aligns with **Maharashtra's Proof of Parking policy**, **IITB NPTEL (`581_Parking`)**, **GBNRTC SEMA (`Aapli Bus` / Metro feeder relief)**, and **OMF `CDS`**, backed visually below without street sensors.
> **Live Figma Prototype & Design System:** https://www.figma.com/design/gm3rZTilnTIdP4446eNaKA (`Foundations`, `Components`, `Screens` with 17 frames, 196 component instances, and 48 interactive `Smart Animate` click transitions)

---

## 1. Real-Life Simulations, User Behavior Stress Tests & Failure Fixes

Before designing buttons, we simulated **10 concrete Nagpur street scenarios** across Sitabuldi (`ZONE-SIT`), Dharampeth (`ZONE-DHA`), and Sadar (`ZONE-SAD`) to uncover where standard parking apps fail:

| # | Real-Life Scenario & User Behavior | Potential Failure Point | How Our Redesigned Flow & UI Solves It |
| :--- | :--- | :--- | :--- |
| **1** | **Rohan (2W Commuter)** opens `?hub=ZONE-SIT` at Variety Sq at 6:30 PM on 3G; denies browser GPS permission. | Map stalls blank or fails waiting for GPS; user closes tab in 5 seconds. | **Hub-First Anchor (`?hub=ZONE-SIT`) + `<500 KB` Cache:** Immediately centers map on Sitabuldi hub coordinates without waiting for GPS; static verified bay directory loads from `localStorage` if 4G drops. |
| **2** | **Priya (4W SUV — Innova)** clicks a WHC Rd showroom WhatsApp link looking for car parking. | Routing any `4W` into a narrow Dharampeth lane (`4.5 m`) gets an SUV stuck. | **`max_vehicle_footprint` Tag + Filter:** `4W Car` filter suppresses `2W_Only` lanes and displays clear amber pill **`Compact 4W / Hatchback Only (No SUV)`** vs. **`All 4W / SUV OK`**. |
| **3** | **Quick-Stop Rider (10-Min Medicine / Parcel Pickup)** refuses to walk 200 m or pay 2-hr parking. | Rider stops with hazard lights on main road, choking traffic. | **`EXPRESS_15M` & `PUDO_DROP_OFF` Chips:** Top filter bar highlights 5-min side-lane mouth drop-offs and 15-min Express bays (`12-min` countdown alert) right at the lane entrance. |
| **4** | **Lane #1 Is Blocked** on arrival by a wedding pandal, delivery tempo, or hawker stall. | User loses trust if app keeps routing drivers to a blocked lane for hours. | **`[Full / Blocked → #2 Reroute]` + 2-Report Circuit Breaker:** 1 tap immediately launches navigation to Rank #2 AND triggers `temporarily_blocked_until = +2h` after 2 independent reports (or 1 shopkeeper flag). |
| **5** | **Informal Attendant Demands ₹30** on a notified ₹5 NMC side lane. | Driver feels scammed and blames the app. | **Official NMC Rate Shield Card:** Tapping *"I Parked Here"* surfaces a high-contrast yellow/black card showing **`₹5 / 2 hrs • ₹10 Daily Cap • ₹100/mo Pass — NO EXTRA FEE`** + 1-tap **`Unauthorized Fee`** flag. |
| **6** | **No Shopkeeper Updated Status for 45 Mins** during peak rush. | App shows stale "Available" (ghost slot) OR hides the legal lane completely. | **Honest Uncertainty + Hourly Prior:** Shows gray pill **`? Uncertain — Legal & Safe to Check`** (never fakes live empty spots) + *"Usually Filling at 6:30 PM"* once `>=14d` logs exist. |
| **7** | **Driver Parks and Forgets to Tap "Leaving (-1)"** after shopping. | Lane stays falsely `Likely_Full` all evening. | **120-Min TTL + Geofence Exit Prompt:** Server auto-expires `QR_DRIVER` check-ins at `120 min` (`expires_at_utc`); client prompts *"Leaving?"* if phone exits geofence (`SharkPark` salted hash). |
| **8** | **Side-Lane Shopkeeper (Ramesh)** is busy billing customers and ignores any complex app. | Live occupancy feed goes dark by Day 3. | **2-Sec "Overflow Brake" + Passive Host Split:** Main-street shops only display a counter QR standee (zero tapping); side-lane shops get landmark credit + 4 giant buttons (`OPEN / FILLING / FULL / BLOCKED`) to protect their own shutter. |
| **9** | **Track-B Clinic / Office Watchman** sits at an empty compound gate from 6–10 PM. | Watchman chases shoppers away unless personally incentivized. | **Watchman Digital Pass Screen:** Scoped `Parking_Attendant` PWA issues ₹10 pass slips (`+1 Issue Pass` = auto `CHECK_IN`) and displays live **`Your Share: ₹70 earned today`**. |
| **10** | **Spammer Submits 5 Fake "Full" / "Blocked" Reports** from one phone, or 4G drops during Metro demo. | Single bad actor manipulates rankings; cloud dependency crashes live demo. | **15-Min Salted `session_hash` Dedup (`HTTP 429`) + Docker Offline Fallback:** Duplicate reports within 15 min merge safely; `DEMO_MODE=true` + local `docker-compose.yml` guarantees zero-network demo resilience. |

---

## 2. End-to-End User Flows (All 4 Roles)

### 2.1 Driver Zero-Login Flow (Discovery $\rightarrow$ Confirmation or Reroute)

```mermaid
flowchart TD
    A["Pre-Choke QR / Short URL / Shop WhatsApp Link (?hub=ZONE-SIT)"] --> B["Instant Mobile PWA Load (<3s, Zero Login)"]
    B --> C["1-Tap Filters: 2W / 4W / 15m Express / PUDO + EN / मराठी / हिं"]
    C --> D["Map Pills + Rank #1 Bottom Sheet (Photo + Landmark Cue + Tariffs + Trust Badges)"]
    D --> E["Tap 'Navigate to Lane Entrance' (Google Maps / OSRM to entrance_lat/lon)"]
    E --> F{"Arrived at Lane Mouth?"}
    F -- "Spot Available" --> G["Tap 'I Parked Here (+1)' + Optional Search Time (<2m / 2-5m / >5m)"]
    G --> H["Active Screen: Saved-Spot Compass + 2h/15m Timer + Official NMC Rate Shield"]
    H --> I["Tap 'Leaving Spot (-1)' / Geofence Prompt / 120m Auto-TTL"]
    F -- "Full or Blocked" --> J["Tap 'Full or Blocked? → Navigate to #2 Nearest Lane'"]
    J --> K["Logs Likely_Full or Blocked_Encroached (Triggers 2-Report Circuit Breaker) & Reroutes to #2"]
```

### 2.2 Shopkeeper, Track-B Watchman & Municipal Flow

```mermaid
flowchart LR
    S1["Main-Street Shopkeeper"] -->|Counter QR Standee + Google/WA Link| D["Diverts Customers Off Main Kerb"]
    S2["Side-Lane Shopkeeper"] -->|2-Sec Counter Sticker / WA Link| B1["4 Giant Buttons: OPEN / FILLING / FULL / BLOCKED"]
    W1["Track-B Watchman / Attendant"] -->|1-Tap Digital Pass| B2["+1 Issue ₹10 Pass / -1 Exit (Auto CHECK_IN + Share Counter)"]
    B1 & B2 -->|"<5s WebSocket / 30s REST Poll"| M1["Driver Live Map Updated"]
    C1["2+ Driver Block Flags in 30m"] -->|Auto-Quarantine 2h| M4["NMC Console: Circuit-Breaker Hotspots + 60-80% Target + Field Audit Gate"]
```

### 2.3 Complete Web App Sitemap, Auth Redirect & Edge-State Flows

Every route in the React PWA and Admin Console is mapped end-to-end below—including offline, rate-limit, empty/overflow, and RBAC error paths:

```mermaid
flowchart TD
    U["Web Entry URL"] -->|"/ or /hub/:zoneId (?vehicle=&lang=)"| M1["Screen 1A: Driver Map Discovery (Zero Login)"]
    M1 -->|"Online & <=400m Bays Available"| M1B["Screen 1B / 1C / 1D: Detail, मराठी/15m Express, or ? Uncertain"]
    M1 -->|"All <=400m Full/Paused"| M5A["Screen 5A: Overflow Lot (800m / Multi-Level)"]
    M1 -->|"4G Drops"| M5O["Screen 5A: Offline Cache Banner (localStorage)"]
    M1B -->|"I Parked Here (+1)"| M2A["Screen 2A: Active Timer + NMC Rate Shield"]
    M2A -->|"Geofence Exit Trigger"| M2C["Screen 2C: Leaving? (-1) Prompt + Trip Saved"]
    M1B -->|"Repeat Report <15m (429)"| T429["Friendly Toast: Already Recorded (15m Window)"]
    U -->|"/login or /v/:counterToken"| L["Screen 5B: Staff Login (POST /auth/login)"]
    L -->|"401 Invalid"| LERR["Screen 5C: 401 Inline Retry & DEMO_MODE Banner"]
    L -->|"Role: Shopkeeper / Watchman / Attendant"| V["Screen 3A / 3B: /verifier (Zone-Scoped)"]
    L -->|"Role: Auditor / Admin"| AD["Screen 4B, 4C & 6A: Triage, Users & Add Lane"]
    L -->|"Role: NMC / Traffic Police"| NMC["Screen 4A, 4B, 4C & 6B: Impact, Zones & QR Studio"]
    V -->|"Cross-Zone Edit Attempt (403)"| F403["Screen 5C: 403 Guard + audit_logs Entry"]
```

| Web Route | User Role | Auth Required | Screen / Edge-State Behavior |
| :--- | :--- | :--- | :--- |
| **`/`** or **`/hub/:zoneId`** | Driver / Rider | None (Zero-PII) | Opens anchored to `?hub=ZONE-*` (**1A** Light/Dark, **1B** Lane Detail & Flex-Zone, **1C** मराठी + `15m Express`, **1D** `? Uncertain` + hourly prior); falls back to `localStorage` offline cache (**5A**) or `800 m` / `Multi-Level Overflow`. |
| **`/parked`** | Driver / Rider | None (`localStorage`) | Active `2-Hr` / `15-Min Express` timer (**2A**), Walk-Back Compass, Official NMC Rate Shield, Geofence Exit Prompt (**2C**), and Quick Reroute + 2×2 Issue Reporting (**2B**). |
| **`/login`** or **`/v/:token`** | Shopkeeper, Watchman, Auditor, Admin | `POST /auth/login` or Counter Sticker | Authenticates (**5B**) and redirects by JWT role; **`5C`** renders `401 Invalid Credentials`, `403 Cross-Zone Blocked`, and `DEMO_MODE=true` offline-resilience notice. |
| **`/verifier`** | Shopkeeper / Watchman / Attendant | JWT (Zone/Lot Scoped) | Renders **Screen 3A** (4-button Overflow Brake) or **Screen 3B** (Track-B Watchman Digital Pass + Share Counter). |
| **`/admin/audit`**, **`/admin/users`**, **`/admin/add-lane`** | Auditor / Admin | JWT (`Auditor` / `Admin`) | Renders **Screen 4B** (`GET/PATCH /complaints` triage + 2h quarantine clear), **Screen 4C** (`POST /users` scoped staff creation), and **Screen 6A** (`POST /parking` + `audit_logs`). |
| **`/nmc`** & **`/qr-posters`** | NMC / Traffic Police / Ops | JWT (`Admin` / `Traffic_Police`) | Renders **Screen 4A** (Impact KPIs & Pre/Post chart), **Screen 4C** (`GET /analytics/zones` 3-Zone comparison + `837 vs 838 ECS` conflict alert + UTF-8 CSV), and **Screen 6B** (QR Poster Studio). |

---

## 3. Outdoor UI/UX Design System (Dribbble + Indian Sunlight Standards)

Synthesized from mobile bottom-sheet map UX patterns and Indian outdoor high-contrast PWA engineering:

* **Sunlight Legibility (100,000 lux):** Avoid pure `#FFFFFF` glare and `#000000` smudge traps—use `#F7F8FA` off-white card surfaces with `#0F172A` slate ink (**$\ge 7:1$ WCAG AAA contrast**).
* **Double-Encoded Statuses (Never Color Alone):** Every map marker and status pill pairs **color + icon + `2px` border + bold tabular text**:
  * **Verified Public Available:** Emerald `#059669` + Shield/Check (`P ₹5 · Free`)
  * **Track-B Partner (`Owner_Authorized_Micro_Lot`):** Teal `#0D9488` (`P ₹10 Partner`)
  * **`EXPRESS_15M` / `PUDO_DROP_OFF`:** Amber `#D97706` (`15m Express` / `PUDO 5m`)
  * **`Unknown_Stale` (>30m):** Cool Slate `#64748B` (`? Uncertain`)
  * **`Temporarily_Blocked` / `Full`:** Crimson `#DC2626` (hidden from Rank #1; flagged in Admin)
* **One-Thumb Ergonomics:** Minimum touch target **`48 × 48 px`** (`52–56 px` for primary CTAs and Shopkeeper buttons), `>= 8 px` spacing, `touch-action: manipulation` (eliminates 300ms mobile tap delay), and paired **icon + concise EN/MR/HI label** on all critical buttons.

---

## 4. Visual UI/UX Mockups (Generated via Nano Banana)

````carousel
![Driver Map Discovery & Rank #1 Side-Lane Bottom Sheet](ui_ux/ui_01_driver_discovery.jpg)
<!-- slide -->
![Driver Active Parked Rate Shield (Left) & Quick Reroute / Issue Sheet (Right)](ui_ux/ui_02_driver_active_reroute.jpg)
<!-- slide -->
![Side-Lane Shopkeeper Overflow Brake (Left) & Track-B Watchman Digital Pass (Right)](ui_ux/ui_03_verifier_watchman.jpg)
<!-- slide -->
![NMC & Traffic Police Impact Dashboard + Field Verification Audit Gate](ui_ux/ui_04_nmc_admin_console.jpg)
<!-- slide -->
![Driver Offline, Overflow & 15m Toast States (Left) & Partner Staff Login (Right)](ui_ux/ui_05_driver_edge_states.jpg)
<!-- slide -->
![Add Surveyed Side Lane & Audit Log (Left) & Printable QR Pole Poster Studio (Right)](ui_ux/ui_06_admin_add_qr_posters.jpg)
<!-- slide -->
![Full Lane Detail & Flex-Zone Schedule (1B), Marathi & 15m Express (1C), Stale Legal + Hourly Prior (1D)](ui_ux/ui_07_driver_detail_marathi_express.jpg)
<!-- slide -->
![Geofence Exit Prompt & Trip Summary (2C) and 401/403 Auth Guards + DEMO_MODE (5C)](ui_ux/ui_08_driver_exit_and_auth_errors.jpg)
<!-- slide -->
![Complaint & Circuit-Breaker Triage (4B) and 3-Zone Analytics, 837 vs 838 ECS & Staff Creation (4C)](ui_ux/ui_09_admin_complaints_users_analytics.jpg)
````

> [!NOTE]
> In Screen `2B` (`ui_02_driver_active_reroute`), the top-right status pill will render **`Live Reroute`** in the production build (replacing the stylized placeholder text).

---

## 5. Complete Screen-by-Screen UI Elements & Actionable Button Inventory

### Screen 1A, 1B, 1C & 1D — Driver Discovery, Detail/Flex-Zone, Marathi Express & Stale Honest State (`DriverMapPage`)
* **Top Floating Header (`1A` Light & Dark Mode):**
  * `[Sitabuldi (ZONE-SIT) ▾]` — Hub selector dropdown (`ZONE-SIT`, `ZONE-DHA`, `ZONE-SAD`).
  * `[EN | मराठी | हिं]` — 1-tap `i18next` toggle persisted in `localStorage`.
  * Filter Chips (`44–48px` height): `[2W Scooter]`, `[4W Car]` (opens optional sub-pill `Hatchback` vs `SUV` warning), `[15m Express]`, `[PUDO Drop]`.
* **Map Canvas Controls (`1A`):**
  * Outlined Map Pills (`P ₹5 · Free`, `P ₹10 Partner`, `15m Express`, `? Uncertain`) — tapping selects & snaps bottom sheet to that lane.
  * `[+]` / `[-]` explicit zoom buttons & `[⌖ Re-center]` button (single-hand outdoor control).
* **Screen 1B (Lane Detail Drawer & Flex-Zone Window):**
  * **3-Photo Strip:** Turn-off entrance, side-lane width, and evening street-light illumination (`street_lit = TRUE`).
  * **Flex-Zone Schedule Card:** `10:00 AM–6:00 PM` Loading Bay $\rightarrow$ `6:00 PM–10:30 PM` Public `2W` Parking (`₹5 / 2 hrs`), plus **`Compact 4W / Hatchback Only`** footprint guard.
  * **`[Navigate to Lane Entrance]`** & **`[I Parked Here (+1)]`** (`52px`).
* **Screen 1C (`मराठी` UI + `EXPRESS_15M` Quick-Stop):**
  * Full localized Marathi UI (`सीताबर्डी (ZONE-SIT)`, `2W दुचाकी`, `बाटा मागील साइड लेन`, `अधिकृत NMC दर: ₹5 / 2 तास • टोइंग नाही`), high-visibility amber **`03:12 left (Alert at 12m)`** countdown banner, and **`[दिशा पहा / Navigate to Entrance]`**.
* **Screen 1D (`Unknown_Stale` >30m & `>=14d` Hourly Prior):**
  * Honest slate **`? Uncertain — Legal & Safe to Check`** badge (never fabricates open slots) + historical prior note (`"Usually Filling at 6:30 PM"` when `>=14d` logs exist) + fallback Track-B lot suggestion.

### Screen 2A, 2B & 2C — Active Parked State, Reroute & Geofence Exit (`ActiveParkingView`)
* **Live Slab Timer Card (`2A`):** `01:42:18 left` (2-hr NMC slab, alerts at `1h 45m`) OR **`15:00` Express countdown** (alerts at `12:00` on `EXPRESS_15M` bays).
* **Official NMC Rate Shield Card:** Bold yellow/black anti-overcharging shield displaying exact official slabs (`₹5 / 2 hrs • ₹10 Daily Cap • ₹100 Monthly Pass — NO EXTRA FEE`) or Track-B partner fixed rate.
* **Actionable Buttons:**
  * **`[Walk Back to My Bike]`** (`48px`) $\rightarrow$ Opens saved `localStorage` bay coordinates in walking compass / Google Maps walking mode.
  * **`[Leaving Spot (-1)]`** (`52px`) $\rightarrow$ Posts `CHECK_OUT` (`expires_at_utc = NULL`) to `POST /occupancy/events`, clears local timer.
  * **`[Report Overcharging / Blocked]`** (`48px`) $\rightarrow$ Opens Screen `2B`.
* **Screen 2C (Geofence Exit Prompt & Trip Saved):** Triggered passively when salted `session_hash` exits the lane radius (`[Yes, Leaving Spot (-1) — Free Bay]` vs `[Still Parked — Keep Active]`) + green **`Trip Saved: ₹5 NMC Official Rate`** card (`18 min parked • Search time: <2 min`).

### Screen 2B — Return / Quick Reroute & Issue Sheet (`RerouteAndIssueSheet`)
* **Instant Reroute CTA (`56px`):** **`[Full or Blocked? → Navigate to #2 Nearest Lane]`** $\rightarrow$ Logs `Likely_Full` or `Blocked_Encroached` signal AND immediately launches navigation to Rank #2 (`Kasturchand Micro-Lot • 140m`).
* **1-Tap Micro-Survey Pills:** `"How long did you search?"` $\rightarrow$ **`[< 2 min]`**, **`[2–5 min]`**, **`[> 5 min]`** (updates `search_time_bucket`).
* **2×2 Issue Reporting Grid (`56px` tiles):** **`[Unauthorized Fee]`**, **`[Blocked / Encroached]`**, **`[Unsafe / Dark]`**, **`[Wrong Location]`** $\rightarrow$ Submits to `POST /complaints` (2 `Blocked`/`Unsafe` flags in 30m trigger 2h Circuit Breaker auto-pause).

### Screen 3A & 3B — Shopkeeper Overflow Brake & Watchman/Attendant PWA (`VerifierPage`)
* **Screen 3A (Side-Lane Shopkeeper — Scoped PIN/Counter Link):**
  * **`[OPEN — Space Available]`** (`56px` emerald) $\rightarrow$ `POST /occupancy/report` (`w = 0.85`).
  * **`[FILLING — Few Spots Left]`** (`56px` amber) $\rightarrow$ `POST /occupancy/report`.
  * **`[FULL — Stop Sending Vehicles]`** (`56px` crimson) $\rightarrow$ `POST /occupancy/report` (`Likely_Full`, immediately throttles incoming traffic).
  * **`[BLOCKED — Pause Lane 2 Hours]`** (`56px` outlined red) $\rightarrow$ Immediate 1-tap `temporarily_blocked_until = +2h` trigger.
* **Screen 3B (Track-B Watchman / Paid-Lot Attendant):**
  * **`[+1 Issue ₹10 Pass]`** (`64px` emerald) $\rightarrow$ Posts `CHECK_IN` (`Parking_Attendant`, `w = 0.90`), increments live occupancy & watchman pass count/share (`₹70 earned`), generates Pass `#104` slip with optional last-4-digit/timestamp note.
  * **`[-1 Vehicle Exit]`** (`64px` slate) $\rightarrow$ Posts `CHECK_OUT`, frees bay immediately.

### Screen 4A, 4B & 4C — NMC Impact, Complaint Triage & Multi-Zone Staff Console (`NmcDashboard` & `AdminOpsPage`)
* **Sidebar & Zone Filter:** `[Impact Overview]`, `[Circuit-Breaker Alerts]`, `[Zone Analytics & Users]`, `[Field Audit Gate]`, `[QR Poster Studio]`, `[CSV Export]` + `[All Zones]`, `[Sitabuldi]`, `[Dharampeth]`, `[Sadar]`.
* **Screen 4A (Impact Overview & GIS Map):** `Main-Street Kerb Occupancy (Target: 60–80% Healthy)`, `Double-Parking Reduction`, `Avg Search Time`, `Slot Turnover / Dwell Time`, Pre/Post Kerbside Vector Bar Chart, Sitabuldi Peak Loss Benchmark (`₹1,65,309/hr — Historical 2017`), and interactive Sitabuldi GIS corridor panel.
* **Screen 4B (Complaint & Circuit-Breaker Triage — `GET/PATCH /complaints`):** Live complaint cards (`NGP-SIT-004 • Blocked_Encroached`, `NGP-DHA-002 • Unauthorized_Fee (₹30)`, `NGP-SAD-009 • Wrong_Location`) with **`[Mark Resolved]`**, **`[Clear 2h Quarantine]`**, **`[Save Complaint Status]`**, and **`[Keep Lane Quarantined (+4h)]`** (`52px`).
* **Screen 4C (Multi-Zone Analytics & Scoped Staff Users — `GET /analytics/zones`, `POST /users`, `GET /analytics/export`):**
  * 3-Zone comparison rows (`ZONE-SIT`, `ZONE-DHA`, `ZONE-SAD`) with provenance badges (`Verified • RITES 2024`, `Verified • ITDP 2024`, `Historical + Audit`) and explicit amber alert: **`RITES 2024 Conflict Preserved: 837 printed vs 838 computed sum ECS (Pending Source Verification)`**.
  * Right panel: **`Create Verifier / Watchman (POST /users)`** (`Full Name`, `Role`, `Assigned Zone ID`, **`[Create Scoped Account]`**) + **`[Export UTF-8 CSV]`**.

### Screen 5A, 5B & 5C — Driver Edge States, Login & Auth Guards (`/login`)
* **Screen 5A (Offline, All-400m-Full Overflow & `429` Toast):**
  * **Amber Offline Strip:** `"Offline Mode — Showing cached verified bays (live counts paused)"` (serves static verified directory from `localStorage`).
  * **Overflow Card (`All 400m Side Lanes Full / Paused`):** Surfaces nearest `Off_Street_Multi_Level` (`NSSCDCL Sitabuldi Multi-Level Lot • 240 2W • 22 4W • ₹5/2h`) with **`[Navigate to Overflow Lot]`** (`48px` blue) and **`[Expand Search to 800m]`** (`48px` outlined).
  * **Friendly `429` Toast:** `"Already recorded within 15 mins — Thank you!"` when duplicate session reports merge.
* **Screen 5B (Partner & Staff Login `/login`):**
  * Inputs: `Zone ID / Email / Phone` + `PIN or Password`.
  * **`[Sign In & Open My Screen]`** (`52px` indigo) $\rightarrow$ `POST /auth/login` + automatic role redirect (`Shopkeeper`/`Watchman` $\rightarrow$ `/verifier`, `Auditor` $\rightarrow$ `/admin/audit`, `NMC` $\rightarrow$ `/nmc`).
  * **`[Scan Counter NFC / QR Sticker]`** (`48px` outlined) $\rightarrow$ Quick token entry for busy shopkeepers.
* **Screen 5C (Auth Guards & `DEMO_MODE` Demo Safety):**
  * Amber **`DEMO_MODE=true`** banner confirming zero-network Docker seed fallback (`?demo=1` local hackathon protection).
  * Crimson **`403 Forbidden — Cross-Zone Edit Blocked`** guard card + `401 Invalid PIN or Credentials` inline state + **`[Back to Assigned Zone (/verifier)]`** CTA.

### Screen 6A & 6B — Add Surveyed Lane & Printable QR Poster Studio (`/admin/add-lane` & `/qr-posters`)
* **Screen 6A (Add Surveyed Side Lane & `audit_logs`):**
  * Inputs: `Zone`, `Lane Name`, `Curb Mode` (`PARKING` / `EXPRESS_15M` / `PUDO_DROP_OFF` / `LOADING_BAY` / `FLEX_ZONE`), `Footprint` (`2W_Only` / `Compact_4W_Hatchback` / `All_4W_Incl_SUV`), `Bay + Entrance GPS`, `[Verify on Map]`, and `2–3` field photo uploads.
  * **`[Save Location & Run Audit Gate]`** (`52px` emerald) $\rightarrow$ Calls `POST /parking` and logs entry in the live **`Immutable Audit Log (audit_logs)`** table below.
* **Screen 6B (Printable QR Pole & Shop Counter Poster Studio):**
  * Selectors: `[Zone]`, `[Format: Pole Board (A3) / Counter Standee]`, `[Lang: EN / मराठी / हिं]`.
  * Live high-contrast yellow/black preview (`"NO PARKING HERE — ₹500 FINE | Scan for Legal ₹5 Side-Lane Parking 80m Ahead • sidelane.app/sit"`).
  * **`[Download Print SVG / PNG]`** (`48px` blue) & **`[Download Counter Standee PDF]`** (`48px` outlined).
