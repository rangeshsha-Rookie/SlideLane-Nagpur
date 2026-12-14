# Product Requirements Document (PRD) v2.2: SideLane Nagpur

**Document Status:** Refined Pre-Development Specification (Phase 2.8 Policy, Curb-Management & UI/UX Gate Complete)  
**Target Mandate:** Junction 2027 Hackathon — *Problem 1: Hidden Parking in Nagpur's Side Lanes*  
**Pilot Corridors:** Sitabuldi (`ZONE-SIT`), Dharampeth & Shankar Nagar (`ZONE-DHA`), Sadar (`ZONE-SAD`)  
**Change Baseline:** Built on `v2.1` (`CHG-01`–`CHG-10`) + **Phase 2.7/2.8 Real-World Adoption, Policy Alignment, Curb-Engineering & UI/UX Refinements (`REF-01`–`REF-13`)**
**UI/UX & Interactive Prototype:** `SideLane_Nagpur_UI_UX_Simulation_Blueprint.md` (`ui_01`–`ui_09`) & Figma (`17` frames `1A–6A`, `196` instances, `48` transitions): https://www.figma.com/design/gm3rZTilnTIdP4446eNaKA

---

## 0. Phase 2.7 Refinement Summary (What Changed from v2.1 → v2.2)

Before starting implementation, five fragile assumptions in `v2.1` were replaced with street-grounded mechanisms informed by Indian mobility systems (*Get My Parking*, *Park+*, *Parkobot*), global research (*Google KDD '19 Parking Difficulty*, *SFpark*, *ParkSense*, *PocketParker*), and open-source geospatial tools (*SharkPark*, *StreetComplete*, *CurbLR*, *OMF CDS*):

1. **Replaced "Mid-Traffic Pole-Only QR" → Pre-Choke, Shopfront & Pre-Trip Pull (`REF-01`):** Drivers cannot safely stop mid-carriageway to scan small QRs. QR/short-URL boards (`sidelane.app/sit`) are positioned 100–200 m *before* choke points at signals, on main-street shop counters/Google Business Profiles, and with traffic wardens, paired with **entrance photos and landmark cues** (e.g., *"Left after Bata Showroom"*).
2. **Replaced "Civic-Goodwill Shopkeeper Tapping" → Incentive-Aligned Roles + Zero-Tap Fallbacks (`REF-02`):** Main-street shopkeepers act as passive QR hosts (saving lost customer sales); side-lane shopkeepers act as **"Overflow Brakes"** (1-tap WhatsApp/counter `FULL` button to prevent shutter blocking + free landmark branding); paid-lot attendants log check-ins passively via **digital ₹5/₹10 pass issuance**; and the system remains 100% functional even with zero shopkeeper taps.
3. **Replaced "Altruistic Driver Check-In" → Selfish Driver Utility Loop + Instant Reroute (`REF-03`):** Tapping *"I Parked Here (+1)"* immediately unlocks a **Saved-Spot Pin + Walk-Back Compass**, **2-Hour NMC Slab Tariff Timer** (alerts at 1h 45m before slab escalation), and **Official NMC Rate Shield Card** (anti-overcharging proof). Returning after navigation offers a 1-tap **`[Full / Blocked — Show #2 Lane]`** button that converts user frustration into live occupancy/blockage signals.
4. **Replaced "Slow Admin-Only Complaint Queue" → Real-Time 2-Report Circuit Breaker & Time Rules (`REF-04`):** Two independent `Blocked_Encroached` / `Unsafe_Dark` flags (or 1 verified shopkeeper flag) within 30 minutes automatically quarantine a lane to `Temporarily_Blocked` for 2–4 hours so drivers are never routed into a blocked trap. Lanes also support time-of-day suitability windows (e.g., 4W day / 2W evening).
5. **Added Always-On Time/POI Baseline + `SFpark` 60–80% Target + `StreetComplete` Mapping (`REF-05`–`REF-08`):** Stale lanes (`>30m`) surface *"Typical for this hour"* baselines once 2–3 weeks of logs exist; Module 4 benchmarks against the `SFpark` **60%–80% kerbside occupancy target**; field surveys leverage OSM `StreetComplete`; and optional existing-CCTV (`ParkingVision`) / off-hours private bays (`Parkobot` style) are framed cleanly in Phase 2.
6. **Added Dynamic Flex Zones, Side-Lane Mouth PUDO & Informal Attendant Formalization (`REF-09`–`REF-10`):** Grounded in NACTO/ITE *Dynamic Curb Management*, *PUDO Zone Allocation*, and ITDP/UITP *Shared Micro-Parking*: (a) the **first 15–20 m of connecting side-lane mouths** can operate as **5-Min PUDO / Delivery Micro-Bays** (autos, cabs, Swiggy/Zomato, shop drop-offs) to stop main-road micro-bottleneck shockwaves while deeper bays (`>20 m`) handle short-stay parking; (b) `curb_use_mode` + `operating_hours_rules` support **Temporal Flex Zones** (morning shop `LOADING_BAY`, midday `PARKING`, evening `2W + PUDO`); (c) existing informal attendants are formally onboarded via fixed ₹5/₹10 digital slips rather than displaced; and (d) Module 4 adds ITE Measures of Effectiveness (**double-parking reduction, dwell time, and slot turnover**).
7. **Promoted Semi-Authorized Micro-Tie-Ups to Day-1 Dual-Track Pilot (`REF-11`):** Public municipal side-lane approvals from NMC can take weeks/months. To avoid cold-start stalls and completely eliminate towing, plot-owner disputes, and dark-alley theft risk, **Semi-Authorized Micro-Tie-Ups (`Owner_Authorized_Micro_Lot`)**—clinics, offices, banks, coaching centers, and shop compounds/setbacks with written owner consent, evening/off-hours availability, and ₹10–₹20/short-stay direct UPI/cash rates—run alongside public side lanes from **Day 1**, verified via `chk_owner_auth_requires_consent` and strict `street_lit = TRUE` + eyes-on-the-street safety gating.
8. **Added Airparking Watchman Incentive & 15-Min Express Bay (`EXPRESS_15M`, `REF-12`):** (a) Track-B onboarding targets **watchmen / security guards / society secretaries** directly with a clear per-vehicle revenue share (e.g., owner/watchman split on ₹10–₹20 slots + optional timestamped pass proof) so gatekeepers actively welcome riders in; and (b) added **`EXPRESS_15M` (15-Minute Express Curb Bay)** between 5-min PUDO and 2-hr parking—with a **12-min countdown alert**—to capture 5–15 min medicine/parcel stops and achieve 20–30 rotations/day per bay.
9. **Added Policy Citations & Completed Figma Design System (`REF-13`):** Anchors problem/policy defense in **IIT Bombay NPTEL `581_Parking`** (carriageway width erosion), **MV Act `>50 km/h` / intersection visibility restrictions**, **Maharashtra's Proof of Parking policy** (digital on-street/off-street delineation), and **GBNRTC SEMA** (**`Aapli Bus` / Maha-Metro feeder relief**), while classifying **Arup, PNNL, Parksy, Cleverciti (`LED`/`ALPR`), Taipei PMDO (magnetic grids), and `techzeero` (`ESP8266`)** strictly for open-API parity and hardware-exclusion rationale; locked visually in the **`17`-frame Figma Prototype (`gm3rZTilnTIdP4446eNaKA`)**.

---

## 1. Product Overview and Vision

SideLane Nagpur is a zero-hardware-first civic mobility platform designed to help drivers and two-wheeler riders **discover, verify, trust, and use unused, legally and safely usable side-lane parking** near Nagpur's congested main streets. Rather than assuming expensive street sensors or dedicated overhead cameras on every block, the system combines verified municipal and field-surveyed geospatial records, incentive-aligned shopkeeper/attendant signals, selfish-utility driver confirmations, and automated blockage protection into a low-friction discovery and diversion layer.

This **v2.2 PRD** preserves the finalized PostgreSQL/PostGIS schema (`PostgreSQL_Schema_v2.1.sql`), `Migration_008_SideLane_Sync.sql`, and `OpenAPI_Specification_v1.1.yaml` while incorporating Phase 2.7 behavioral, operational, and field-resilience extensions. The central workflow is:

**Pre-choke / Pre-trip QR discovery → Side-lane identification (with entrance photo & landmark cue) → Legal, physical & circuit-breaker verification → Entrance navigation → Selfish-utility confirmation (`Saved Spot + 2h Timer + Rate Shield`) or 1-tap `Full/Blocked` instant reroute → Time-decayed & baseline-backed occupancy → Measurable kerbside relief (`60–80%` target band).**

All modules remain **proposed design specifications** and are not yet implemented.

---

## 2. Actual Problem Definition (Grounded in Nagpur Evidence & Street Psychology)

The official Junction 2027 problem statement identifies that on Nagpur's main streets—specifically around **Sitabuldi, Dharampeth, and Sadar**—vehicles pile up along the kerb at peak hours, narrowing the carriageway and choking traffic, while connecting side lanes just a few metres away often have empty space where vehicles could legally and safely park. Drivers do not know about this space, cannot tell whether it is free, and do not trust it enough to use it.

Nagpur-specific sources substantiate four structural root causes, compounded by three practical street-behavior barriers:

1. **Main-Street Kerbside Saturation & Economic Loss:** In Sitabuldi, Patni, Landge, and Gupta (2017) measured a peak-period volume-to-capacity ($V/C$) ratio of `1.265` (Level of Service F), generating **₹1,65,309/hr** in combined congestion losses (₹93,108/hr Value of Time, ₹58,241/hr excess fuel, ₹13,960/hr $\text{CO}_2$). The *Draft CMP for Nagpur* (RITES, 2024–2025, Table 2.34) recorded 435 cars and 662 two-wheelers (`837` ECS printed total; `838` ECS arithmetic sum across 10 stretches, preserved without silent resolution), including `66` ECS on Mount Road (Sadar) and `43` ECS (`128` 2W, `6` cars) between Variety Chowk and Loha Pul. In Shankar Nagar/Dharampeth, the *Shankar Nagar Satellite Parking Report* found unplanned on-road parking reducing a two-lane road to one effective lane (`~1,500` 2W + `230` 4W peak demand), while *The Live Nagpur* (Nov 2025) documented evening showroom spillover along West High Court Road.
2. **Invisibility of Nearby Alternatives & Blind Turn-Offs:** *Nagpur Updates* (May 2025) reported that NSSCDCL's ₹5 Crore automated multi-level lot in Sitabuldi (`240` 2W, `22` 4W) sat unused for months because approach encroachments hid it from drivers. Meanwhile, both the *Updated CMP* (2018) and *Draft CMP* (2024–2025, Table 2.86) rate on-street paid public parking at **LOS 4 ("Not Available")**. In moving traffic, drivers cannot see inside narrow connecting alleys to judge width, legality, or space availability, so they keep circling main streets.
3. **Trust, Enforcement & Informal "Vasooli" Deficit:** City-wide traffic enforcement logged **>78,000 illegal parking cases in 295 days**, led by Sitabuldi (**>22,300 cases/year**) (*Nagpur Parking Guide*). Drivers avoid unfamiliar side lanes due to unauthorized attendants charging arbitrary ₹20–₹50 fees without receipts (despite NMC Table 55 rates of ₹5/2h for 2W and ₹10/2h for 4W), fear of towing under MV Act Sections 122/177, and fear of blocked gates or resident disputes.
4. **Absence of Open Street-Level GIS, Live Feeds & Zero-Friction UX:** NMC and Traffic Police surveyed 75 roads to demarcate 51 designated parking zones (`~13,500` 2W, `4,000` 4W) and trialed 21 off-street spots, yet exact coordinates and polygons are not publicly hosted and no open municipal live occupancy API exists. Furthermore, riders in traffic will never download a native app or complete login/OTP flows just to park for 20 minutes—and neither busy shopkeepers nor hurried drivers will manually log status updates out of pure civic goodwill without immediate personal utility.

---

## 3. Proposed Solution (Four-Module Zero-Effort Signal Stack)

SideLane Nagpur retains its clean **four-module, zero-hardware-first architecture**, strengthened with a **Zero-Effort Signal Stack** that eliminates single-point human reporting failure:

1. **Module 1 — Driver Parking Discovery (Side-Lane-First & Selfish-Utility Loop):** Mobile-first web PWA accessed via **pre-choke signal QR/short-URL boards** (`sidelane.app/sit`), **main-street shopkeeper counter/Google/WhatsApp links**, or **traffic warden cards** (zero login, zero Play Store install). Prioritizes verified side-lane bays within `400 m` walking distance ahead of secondary off-street overflow lots, excludes any `Temporarily_Blocked` lane flagged by the real-time circuit breaker, routes drivers to **exact side-lane entrance coordinates** (`entrance_latitude`, `entrance_longitude`) with a **landmark cue & entrance photo**, displays `main_street_anchor`, `drive_diversion_distance_m`, `walk_back_minutes` (`1.3×` pedestrian detour factor), time-of-day suitability rules, 2W/4W filtering, NMC Table 55 tariff cards, EN/MR/HI languages, and **F1.6 Selfish-Utility Confirmation** (*Saved-Spot Pin + 2-Hr Tariff Timer + Official Rate Shield*) alongside 1-tap **`[Full / Blocked — Instant #2 Reroute]`**.
2. **Module 2 — Parking Occupancy, Circuit-Breaker & Trust Engine:** Zero-hardware availability estimation fusing: (a) **authorized attendant digital slip / verifier check-ins** (`w = 1.00 / 0.90`), (b) **side-lane shopkeeper 1-tap "Overflow Brake" updates** (`w = 0.85`, via WhatsApp/NFC counter link), (c) **corroborated driver reports & `Full/Blocked` reroute taps** (`w = 0.50`, quorum `>= 2`), and (d) **active `CHECK_IN` events** (with **120-minute auto-expiry TTL** `expires_at_utc` and optional client-side geofence departure prompt). Applies a **20-minute exponential confidence decay**, **30-minute stale cutoff (`Unknown_Stale`)**, **10%/20% dual-threshold hysteresis**, and a **2-report auto-quarantine Circuit Breaker** (`Temporarily_Blocked`). Stale legal side lanes remain discoverable with *"Availability Uncertain — Legal & Safe to Check"* plus an optional *"Typical for this hour"* baseline (`Estimated Data`) once 2–3 weeks of pilot logs exist.
3. **Module 3 — Parking Verification & Stakeholder Operations (Streamlined MVP):** Role-differentiated access separating **Main-Street QR Hosts** (passive customer-parking standee, zero daily tapping), **Side-Lane Shopkeepers** (scoped 1-tap `Open/Filling/Full` + `Blocked` overflow brake + landmark attribution), **Paid-Lot Attendants** (digital ₹5/₹10 pass issuance = automatic occupancy tick), and **Municipal Auditors** enforcing the **Legal vs. Physical Verification Gate** (`chk_nmc_auth_requires_coords` + lane width + lighting + entrance photo).
4. **Module 4 — NMC and Traffic Police Impact Dashboard:** Displays side-lane utilization, main-street-to-side-lane QR/link diversion funnel, **pre/post main-street kerbside vehicle count deltas benchmarked against the `SFpark` 60%–80% target occupancy band**, circuit-breaker blockage hotspots (actionable enforcement clearing targets), and search-time reduction—with every metric explicitly tagged `Verified Actual Data`, `Historical Data`, `Estimated Data`, or `Simulated Data`.

---

## 4. Target Users, Real-World Incentives & Stakeholders

| Group | Role | Why They Actually Use It (Real-World Incentive) | Key Friction / Guardrail |
| :--- | :--- | :--- | :--- |
| **2W Riders & 4W Drivers** | End users | Avoid ₹500 MV Act challans & ₹30 illegal vasooli; unlock **Saved-Spot Pin + 2-Hr Tariff Timer + Official ₹5 Rate Shield**; instant #2 reroute if full | Zero app install, zero login; must not be sent into narrow 2W lanes (4W) or blocked alleys |
| **Main-Street Shopkeepers** | Passive QR & Link Hosts | Stop losing customers who drive away when main-road kerbside is choked or policed; put standee on counter & link on Google Maps/WhatsApp | **Zero daily tapping expected**—pure customer-retention tool |
| **Side-Lane Shopkeepers** | Overflow Brakes & Landmarks | Stop jammed vehicles from blocking their own shutter (`FULL` brake button) + gain walk-in footfall & free landmark naming on driver cards | Won't open a complex app; requires 2-sec WhatsApp reply or NFC/QR counter sticker |
| **Paid-Lot Attendants** | Ground-truth updaters | Issuing digital ₹5/₹10 pass/UPI slip logs occupancy automatically while cutting cash-dispute friction | Budget Android phones, intermittent 4G; needs 1-tap `+1 / -1` or slip flow |
| **NMC & Traffic Police** | Governance & enforcement | Shift from pure challan conflict to *"scan & divert 80m left"*; target **60–80% kerbside relief** & pinpoint recurring encroachment hotspots | Require strict separation of verified vs. simulated data and zero fabricated legal claims |
| **Side-Lane Residents** | Community protection | Prevent blocked driveways and unauthorized spillover via 1-tap `Blocked_Encroached` / `Unauthorized_Fee` reporting | 2-report circuit breaker immediately suppresses abusive lanes |

---

## 5. User Personas

* **Rohan (2W Commuter, Sitabuldi):** Sees a pre-choke board at Variety Chowk (`sidelane.app/sit`), checks legal 2W side lanes in 10 seconds, navigates to the lane mouth behind a landmark shop, taps *"I Parked Here"* to get his **2-Hr ₹5 Rate Shield Card** (warding off an informal attendant demanding ₹20) and walk-back pin.
* **Priya (4W Driver, Dharampeth / West High Court Rd):** Clicks a showroom's WhatsApp/Google *"Customer Parking"* link *before* entering WHC Rd; filters to `VEH-4W` (respecting time-of-day lane width rules), sees an entrance photo & trust badge, and if the #1 lane turns out to be blocked by a delivery tempo, hits **`[Blocked — Next Lane]`** to reroute immediately to #2 while triggering the circuit breaker.
* **Ramesh (Side-Lane Shopkeeper, Sadar / Mount Rd):** Never manages an analytics app. Gets landmark credit (*"Turn left at Ramesh Stationery"*) bringing shoppers past his door, and taps `FULL` via his counter sticker / 6 PM WhatsApp link whenever the lane nears capacity so bikes don't block his shutter.
* **Inspector Deshmukh & NMC Planner:** Uses Module 4 to see whether QR diversions reduced WHC Rd / Sitabuldi kerbside counts toward the `60–80%` healthy threshold, and dispatches beat officers to side lanes repeatedly flagged by the `Temporarily_Blocked` circuit breaker.

---

## 6. Complete User Journeys (Synchronized v2.2)

### Journey A: Pre-Choke / Pre-Trip Discovery to Selfish-Utility Confirmation & Reroute
1. **Trigger:** Driver sees a high-contrast pre-choke signal board (*"Congestion Ahead — Legal ₹5 Side-Lane Parking: sidelane.app/sit"*), a Traffic Warden card, or clicks a main-street shop's Google/WhatsApp parking link before arriving.
2. **Instant Browser Load & Filter:** Lightweight PWA opens anchored to that hub (`?hub=ZONE-SIT`); driver taps **2-Wheeler** or **4-Wheeler** and language (`EN` / `मराठी` / `हिन्दी`) in 1 tap.
3. **Side-Lane-First Selection (Circuit-Breaker Protected):** System logs impression in `recommendation_results`, filters out `Unverified_Candidate`, `Remote_Screened`, time-restricted, and `Temporarily_Blocked` lanes, and ranks nearby **verified side-lane bays** first with **entrance photo, landmark cue, `drive_diversion_distance_m`, `walk_back_minutes`, legal/trust badge, NMC tariff, and honest occupancy + time-of-day baseline**.
4. **Navigate to Entrance:** Driver taps **"Navigate to Lane Entrance"** (`driver_clicked_navigate = TRUE`, saved to `localStorage`), opening turn-by-turn directions to `(entrance_latitude, entrance_longitude)`.
5. **Outcome Branch (Parked vs. Full/Blocked):**
   * **If Parked (`F1.6`):** Driver taps **"I Parked Here (+1)"** (optional 1-tap search time `<2m` / `2-5m` / `>5m`), writing a `CHECK_IN` in `entry_exit_events` (`expires_at_utc = +120 min`) and immediately unlocking **Saved-Spot Walk-Back Pin + 2-Hr Tariff Timer + Official NMC ₹5/₹10 Rate Shield Card**. On departure, taps **"Leaving Spot (-1)"** (assisted by optional client-side geofence exit prompt or 120-min TTL auto-expiry).
   * **If Full or Blocked on Arrival:** Driver taps **`[Full / Blocked — Show Next Lane]`**, logging a high-signal `Likely_Full` report or `Blocked_Encroached` complaint (triggering the 2-report circuit breaker) and instantaneously redirecting navigation to Rank #2.

### Journey B: Shopkeeper "Overflow Brake" & Attendant Pass Update
1. **Main-Street Shopkeeper (Passive):** Places QR standee at counter and adds hub link to Google/WhatsApp profile (zero daily app usage).
2. **Side-Lane Shopkeeper / Attendant:** Opens pre-scoped 1-tap toggle via counter NFC/QR sticker or peak-hour WhatsApp link (`Open / Filling / Full / Blocked`), or issues a digital ₹5/₹10 pass (`CHECK_IN`).
3. Freshness timer resets immediately and broadcasts via WebSocket (`/ws/occupancy/{zone_id}`) or 30s REST polling fallback within `5 seconds`.

### Journey C: Authority Impact & Encroachment Review
1. NMC / Traffic Police open Module 4 filtered by `ZONE-SIT`, `ZONE-DHA`, or `ZONE-SAD`.
2. View **Pre/Post Main-Street Kerbside Counts** (`traffic_observations`) benchmarked against the **60%–80% healthy curb target**, **QR/Link Diversion Funnel**, **Search-Time Reduction**, and **Circuit-Breaker Encroachment Hotspots**, all explicitly provenance-badged.

---

## 7. Functional Requirements (Synchronized v2.2)

### 7.1 Module 1: Driver Parking Discovery
* **F1.1 — Side-Lane-First Interactive Map, Dual-Track Supply & Circuit-Breaker Filter:** Ranks verified `On_Street_Side_Lane` and Day-1 `Owner_Authorized_Micro_Lot` bays within `400 m` walking distance ahead of `Off_Street_*` overflow; strictly excludes `Unverified_Candidate`, `Remote_Screened`, `placeholder_flag = TRUE`, and active `Temporarily_Blocked` lanes from top routing. *Acceptance:* Map loads `< 3s` on 4G; zero unverified or circuit-breaker-quarantined lanes routed as available.
* **F1.2 — 2W / 4W Vehicle, Footprint & Time-Window Flex Filtering:** Filters by `allowed_vehicle_types`, `curb_use_mode` (`PARKING`, `EXPRESS_15M`, `PUDO_DROP_OFF`, `LOADING_BAY`, `FLEX_ZONE`), lane width suitability (DCP Traffic May 2025 / IRC:SP:12-2015), `max_vehicle_footprint` (`2W_Only`, `Compact_4W_Hatchback`, `All_4W_Incl_SUV`), and time-of-day Flex Zone schedules (`operating_hours_rules`—e.g., morning loading bay, daytime 4W/2W parking, evening 2W + 5-min PUDO / 15-min `EXPRESS_15M` quick-stop mouths). *Acceptance:* `VEH-4W` filter returns zero 2W-only or evening-narrowed lanes during restricted windows and clearly flags `Compact_4W_Hatchback` limits, `EXPRESS_15M` caps, and 5-min PUDO mouths.
* **F1.3 — 3-Tier Legal/Verification Badges, NMC Rate Shield & Multi-Photo Landmark Card:** Displays decoupled `legal_status` + `verification_status` badges, NMC Table 55 / HC cap rates (including `₹100/mo` 2W and `₹250/mo` 4W High Court passes), MV Act Sec. 122/177 high-challan warnings, **entrance landmark cue**, and **2–3 verified lane photos** (`entrance` turn-off + `bay width/surface` + `lighting`). *Acceptance:* 100% tariff accuracy against `Nagpur_Parking_Tariffs_v2.csv`.
* **F1.4 — Pre-Choke Short-URL/QR Deep-Link, WhatsApp Share Card & Entrance Routing:** Supports short hub URLs (`?hub=&vehicle=`) and zero-cost `wa.me` WhatsApp share/quick-reply cards for main-street shops, routes to `(entrance_latitude, entrance_longitude)` via Google Maps/OSRM, and displays `main_street_anchor`, `drive_diversion_distance_m`, and `walk_back_minutes` (`1.3×` detour). *Acceptance:* `<= 2 taps` from QR/link open to entrance navigation; zero login.
* **F1.5 — Multilingual UI (`EN` / `मराठी` / `हिन्दी`):** 1-tap switcher persisted in `localStorage`. *Acceptance:* Zero layout overflow across all three scripts.
* **F1.6 — Selfish-Utility Confirmation, Express Timer, Instant Reroute & Rate Shield:** 1-tap *"I Parked Here (+1)"* + optional `search_time_bucket` (`<2m`, `2-5m`, `>5m`, `skipped`) writes `entry_exit_events` (`+120 min` TTL; `15 min` countdown alert on `EXPRESS_15M` bays at `12 min`) and unlocks **Saved-Spot Pin + Adaptive Tariff Timer (2-Hr Slab / 15-Min Express) + Official Rate Shield Card**. Return flow includes 1-tap **`[Full / Blocked — Next Lane]`** instant reroute + optional geofence-exit departure prompt (`SharkPark` zero-PII pattern). *Acceptance:* Zero PII stored; reroute logs signal and switches to Rank #2 in 1 tap.

### 7.2 Module 2: Parking Occupancy, Circuit-Breaker & Trust Engine
* **F2.1 — Zero-Hardware Confidence, Freshness & Baseline Fallback Engine:** Computes `estimated_available = verified_total_cap - estimated_occupied`, guards `NULL/0` capacity → `Unknown` and negative availability → `Invalid_OverCapacity`, applies `20-min` exponential half-life decay, `30-min` stale cutoff → `Unknown_Stale`, `30%` confidence gate → `Uncertain`, and `10% / 20%` hysteresis. Active driver `CHECK_IN` events expire at `expires_at_utc` (`120 minutes`). Stale legal lanes remain visible with *"Availability Uncertain — Legal & Safe to Check"* plus optional *"Typical for this hour"* historical band (`Estimated Data`) once `>= 14 days` of real pilot observations exist. *Acceptance:* `10/10` engine test cases (`TC-01`..`TC-10`) + circuit-breaker tests pass.
* **F2.2 — Attendant/Watchman Pass & Shopkeeper "Overflow Brake" Check-In:** High-trust updates (`w = 1.00` verifier, `0.90` attendant / Track-B watchman digital pass with optional timestamped entry slip, `0.85` shopkeeper counter/WhatsApp 1-tap) reset freshness decay and propagate within `5s` via WebSocket/30s fallback.
* **F2.3 — Crowdsourced Reports, 15-Min Dedup & 2-Report Auto-Quarantine Circuit Breaker:** Salted `session_hash` deduplicates repeat reports within `15 minutes` (`429`); requires `>= 2` independent reports to override occupancy state. Additionally, `>= 2` independent `Blocked_Encroached` / `Unsafe_Dark` flags within `30 minutes` (or `1` verified shopkeeper/verifier block flag) automatically set `temporarily_blocked_until = NOW() + 2 hours` and suppress the lane from top recommendations.

### 7.3 Module 3: Parking Verification & Stakeholder Management (Streamlined MVP)
* **F3.1 — Scoped PIN/JWT Access Control:** Restricts shopkeepers/attendants to their assigned `parking_id` / `zone_id` (supporting friction-free counter sticker / WhatsApp deep-link tokens); only Municipal Admins can promote `legal_status`. *Acceptance:* Cross-zone/unauthorized edits return `403 Forbidden` and write `audit_logs`.
* **F3.2 — Legal vs. Physical Field Audit Gate:** Enforces that `NMC_Authorized` cannot be saved unless `latitude`, `longitude`, `entrance_latitude`, `entrance_longitude` (for `On_Street_Side_Lane`), numeric capacity, `lane_width_m` suitability (`max_vehicle_footprint`), `street_lit = TRUE` / active shop surveillance (anti-theft gate), and `source_reference` are present and `verification_status IN ('Field_Verified', 'Documented_Facility')` (explicitly blocking `Remote_Screened`). Similarly enforces `chk_owner_auth_requires_consent` for `Owner_Authorized_Micro_Lot` (requires `Field_Verified`, coordinates, and owner-consent `source_reference`). Captures `landmark_cue` and 2–3 field photos (`entrance_photo_url` + `lane_photo_urls`) during audit. *Acceptance:* API returns `422` and DB constraints block incomplete promotions.
* **F3.3 — Automated Circuit-Breaker Triage (MVP) & Multi-Stage SLA Queue (Deferred):** Blocked/encroached spikes automatically surface as priority alerts in Module 3/4; full multi-stage SLA ticketing remains deferred post-MVP.

### 7.4 Module 4: NMC and Traffic Police Dashboard
* **F4.1 — Side-Lane Utilization & Provenance Dashboard:** Shows Sitabuldi, Dharampeth, and Sadar utilization with explicit `Verified Actual Data`, `Historical Data`, `Estimated Data`, or `Simulated Data` badges.
* **F4.2 — Main-Street Diversion, `SFpark` 60–80% Kerbside Benchmark, ITE MOEs & Blockage Hotspots:** Tracks QR/link-to-side-lane diversions (`recommendation_results` → `entry_exit_events`), **pre/post main-street kerbside vehicle count & double-parking deltas** (`traffic_observations`) benchmarked against the **60%–80% healthy curb occupancy target**, **dwell time & slot turnover rate** (separating 5-min PUDO vs. 2-hr parking), search-time reduction, circuit-breaker blockage hotspots, and Sitabuldi `₹1,65,309/hr` congestion-cost reference.
* **F4.3 — Automated Weekly Enforcement Exports (Deferred Post-MVP):** Basic table/CSV view suffices for MVP.

---

## 8. Non-Functional Requirements & Constraints

* **Performance:** `< 500 KB` gzipped initial mobile payload (excluding map tiles & lazy-loaded entrance thumbnails); `< 3s` interactive load on 4G; `< 300 ms` API read latency.
* **Usability:** `>= 44×44 px` touch targets; outdoor high-contrast palette; `<= 2 taps` from QR/short-URL open to entrance navigation; zero login for drivers.
* **Zero-Hardware Day-1 Constraint:** No ultrasonic sensors, LoRa gateways, ESP32-CAMs, or mandatory shopfront CCTV required on any street.
* **Strict Legal, Remote-Screening & Data Integrity:** Never label `Unverified_Candidate` or `Remote_Screened` lanes `NMC_Authorized`; never mix comparative testing data (Old Panvel, Vashi, Vasai, Jogeshwari) into Nagpur datasets; never fabricate live municipal feeds or fake live occupancy when stale; clearly badge all simulated/estimated data.

---

## 9. Streamlined MVP Scope & Future Phase 2 Extensions

* **In MVP:** F1.1–F1.6 (incl. Dual-Track Public + `Owner_Authorized_Micro_Lot` supply, WhatsApp share card, Saved-Spot + 2-Hr Timer + Rate Shield + Instant Reroute), F2.1–F2.3 (incl. 2-Report Circuit Breaker + 120m TTL), F3.1–F3.2, F4.1–F4.2 (incl. 60–80% kerbside target & ITE MOEs).
* **Deferred Post-MVP:** F3.3 (full multi-stage dispute SLA queue), F4.3 (scheduled weekly exports), self-service admin user-management UI.
* **Phase 2 Optional Extensions (Zero New Street Hardware — Excluded from MVP Critical Path):**
  1. **Existing-Shopfront CCTV Count Feed (`oxedom/parker` / `ParkingVision` pattern):** Optional opt-in for cooperative side-lane shopkeepers who *already* have an outdoor RTSP camera, processing anonymous counts locally without storing video or installing street hardware.
  2. **Automated P2P Marketplace & Scheduled Slot Reservations (`ParkSaarthi` / `Parkobot` marketplace):** Scaling Day-1 manual micro-tie-ups into self-service homeowner/society slot booking with automated escrow/payouts once pilot density is proven.
  3. **ML Difficulty & Demand Forecasting (`Google KDD '19` / `arXiv:2508.14125`):** Gradient-boosted / Random Forest / BNN models unlocked only after `>= 90 days` of real Nagpur check-in logs exist.
* **Permanently Excluded from MVP:** Street-embedded IoT sensors (`HC-SR04`, `ESP32-CAM`, LoRa), payment gateway custody (lightweight UPI merchant receipt links for attendants require no payment custody), and mandatory native app installs.

---

## 10. Unresolved Requirements & Pre-Launch Gates

1. **Field GPS, Width, Landmark & Capacity Survey (Critical):** Exact `entrance_latitude/longitude`, bay coordinates, lane widths (`max_vehicle_footprint`: 2W vs. Compact 4W vs. All 4W/SUV), 2W/4W capacities, **2–3 field photos (entrance + bay width + lighting)**, and **landmark cues** for 5–10 real side lanes each in Sitabuldi, Dharampeth, and Sadar must be collected via the physical field survey (`SideLane_Nagpur_Tomorrow_Survey_Final_Sheet.xlsx`, accelerated via OSM `StreetComplete` street-parking quests).
2. **Pre-Pilot Main-Street Baseline Counts (Critical for Impact Proof):** 15-minute peak-hour kerbside vehicle counts and 30-driver intercept search-time samples on Sitabuldi Main Rd, West High Court Rd, and Mount Rd must be recorded prior to pilot testing.
3. **Shopkeeper & Attendant Pilot Onboarding (Operational Gate):** Identify 3–5 main-street QR host shops and 1–2 side-lane "Overflow Brake" shops / paid-lot attendants per pilot zone, and place pre-choke boards at signal approaches (Variety Sq, Jhansi Rani Sq, Shankar Nagar Sq).
4. **NMC 51-Zone GIS Verification:** Official shapefiles for the 51 NMC zones remain pending response from `nmcegov@gmail.com`.
5. **Tariff Promotion Freshness:** May 2025 free promotional status at Sitabuldi Multi-Level Lot and 21 trial off-street spots requires fresh verification (`Needs_Fresh_Verification`).
