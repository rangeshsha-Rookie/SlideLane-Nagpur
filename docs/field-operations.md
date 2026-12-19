# Field Operations, Dataset Pipeline & Phased Rollout

SideLane Nagpur is built for practical municipal operations—combining transparent data provenance with low-friction field workflows for shopkeepers, watchmen, and NMC Traffic Police.

---

## 1. Dataset Provenance & Verification Pipeline

1. **Nagpur Corridor Benchmarks (`data/seeds_v2/Nagpur_Parking_Zones_v2.csv`, `Nagpur_Traffic_Data_v2.csv`):**
   - **Sitabuldi (`ZONE-SIT`):** `>22,300` illegal parking cases/year; peak $V/C = 1.265$ (LOS F); `₹1,65,309/hr` congestion loss (Patni et al., 2017).
   - **Dharampeth (`ZONE-DHA`):** Peak demand `~1,500` 2W + `230` 4W along WHC Rd and Central Bazaar Rd; ITDP Nagpur NMT audits (2024–25).
   - **Sadar (`ZONE-SAD`):** Mount Rd peak accumulation (`66` ECS); Mangalwari Bazar 2025 projected demand (`1,022` weekday / `1,784` weekend ECS). *(RITES Draft CMP Table 2.34 discrepancy of `837` printed vs. `838` computed ECS is explicitly preserved.)*
2. **Remote Screening (`SideLane_Nagpur_Top80_Remote_Screened_Staging.csv`):**
   - Candidate side lanes screened for approach geometry and `<=400 m` walk proximity. Kept strictly separate from `Field_Verified` lanes.
3. **Field Survey Ingestion (`data/ingest_field_survey.py`):**
   - Validates Nagpur bounding-box (`Geo Guard`), usable width (`>=3.7 m` for compact 4W), `street_lit` status, and required entrance/side-view/lighting photos (`street_view_images/`) before promotion to `Field_Verified`.
   - Non-Nagpur comparative test cities remain strictly isolated from Nagpur seeds.

---

## 2. Field Partner SOPs

- **Side-Lane Shopkeepers:**
  - Onboard via **Partner Sign-Up** → NMC Admin verifies location and issues a one-time temporary PIN.
  - Receive landmark credit on driver cards and use the 4-button **Overflow Brake** (`OPEN`, `FILLING`, `FULL`, `BLOCKED`) to keep shopfronts clear.
- **Track-B Compound Watchmen:**
  - Operate Day-1 private/clinic/office compounds with official NMC Rate Shield caps (`₹5` 2W / `₹10` 4W).
  - Tap `+1 Issue Pass` / `-1 Vehicle Exit` to update live driver map capacity and track their `50%` revenue share in real time.
- **Pre-Choke QR Signage (`QR Poster Studio`):**
  - Export print-ready **Pole Boards (`A3`)**, **Counter Standees (`A5`)**, and **Gate Stickers (`15cm`)** in English, मराठी, and हिन्दी (`PNG`, `JPG`, `SVG`, `PDF`).

---

## 3. Three-Phase Municipal Rollout

| Phase | Timeline & Scope | Operational Actions | Key Success Metrics |
| :--- | :--- | :--- | :--- |
| **Phase 1: Controlled Pilot** | **Days 1–30** · Sitabuldi (`Modi Lanes 1–3` + `5` Track-B compounds) | Install A3 Pre-Choke QR Pole Boards `100–200 m` upstream; switch `DEMO_MODE=false` with `Field_Verified` lanes only. | `60–80%` healthy kerb band; `<3 s` QR-to-map load; zero rate disputes. |
| **Phase 2: Corridor Scale-Up** | **Days 31–90** · Dharampeth & Sadar | Ward-level NMC Traffic Police SLA for `Blocked_Encroached` alerts; expand IST Flex-Zones (morning loading → evening 2W). | Reduction in main-road double-parking & peak-hour carriageway recovery. |
| **Phase 3: Citywide Open Curb** | **Months 4+** · All `51` Nagpur Zones | Publish OMF **Curb Data Specification (`CDS`)** feed for navigation apps & `Aapli Bus` / Maha-Metro feeder integration. | Citywide digital curb registry replacing ad-hoc paper surveys. |
