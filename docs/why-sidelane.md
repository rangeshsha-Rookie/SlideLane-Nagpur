# Why SideLane & Design Decisions

This document explains the ground reality in Nagpur, the failure modes of conventional smart-parking systems, and the **Architecture Decision Records (ADRs)** behind SideLane Nagpur.

---

## 1. The Ground Problem in Nagpur

Commercial arteries across Nagpur—especially **Sitabuldi (`ZONE-SIT`)**, **Dharampeth (`ZONE-DHA`)**, and **Sadar (`ZONE-SAD`)**—suffer severe peak-hour congestion even when legal side lanes and off-hours private compounds `50–100 m` away sit underutilized.

- **Sitabuldi:** `>22,300` illegal parking cases/year; peak $V/C = 1.265$ (**LOS F**); `₹1,65,309/hr` estimated congestion loss (Patni et al., 2017).
- **Dharampeth:** Peak showroom spillover along WHC Road and Central Bazaar Road (`~1,500` 2W + `230` 4W peak demand).
- **Sadar:** Mount Road peak accumulation (`66` ECS) and Mangalwari Bazar projected demand (`1,022` weekday / `1,784` weekend ECS).
- **Citywide:** `>78,000` illegal parking cases in `295` days across `51` zones (`75` surveyed roads).

Drivers skip nearby side lanes not because space is absent, but because approaches are **invisible from moving traffic**, **legally ambiguous**, and exposed to **informal overcharging ("vasooli")**.

---

## 2. Architecture Decision Records (ADRs)

### ADR-01: Zero Street Hardware + Zero-Install Web PWA
- **Decision:** Use pre-choke QR pole boards (`100–200 m` upstream) opening a lightweight React PWA (`<500 KB` budget) instead of ground magnetic/ultrasonic sensors or native mobile apps.
- **Why:** Ground sensors face high CAPEX, road-resurfacing damage, and monsoon wear; riders stopping for 10–15 minutes refuse to download a 40 MB app.

### ADR-02: Honest `? Uncertain` Over Fabricated Slot Counts
- **Decision:** Apply a `20-minute` exponential freshness half-life and transition stale bays (`>30m`) to `Unknown_Stale` (*"Availability Uncertain — Legal & Safe to Check"*), optionally paired with `>=14d` hourly priors tagged `Estimated Data`.
- **Why:** Showing stale "open" numbers ("ghost slots") destroys commuter trust after a single wasted detour.

### ADR-03: Dual-Track Supply (`NMC_Authorized` + Day-1 Track-B Compounds)
- **Decision:** Pair public municipal side lanes with owner-authorized clinic/office/coaching compounds (`Owner_Authorized_Micro_Lot`) staffed by watchmen issuing fixed-rate digital passes.
- **Why:** Allows immediate corridor relief without waiting months for municipal tender cycles.

### ADR-04: 3-State Mobile Sheet & Out-of-City GPS Guard
- **Decision:** Build a draggable 3-state Google-Maps-style bottom sheet (`Minimized ↔ Peek/Split ↔ Expanded`) and decouple **User GPS** from **Selected Destination** and **Search Radius**.
- **Why:** Keeps `~80%` of the mobile viewport open for the map and ensures remote reviewers outside Nagpur still see accurate hub-based walking times (`1.3×` detour factor).

---

## 3. Data Provenance & Conflict Preservation

- **Multi-Stage Screening:** Candidate lanes in `SideLane_Nagpur_Top80_Remote_Screened_Staging.csv` are kept strictly separate from `Field_Verified` lanes until audited with entrance/side-view/lighting photos and Nagpur bounding-box (`Geo Guard`) checks.
- **Transparent Benchmark Preservation:** Where source studies conflict—such as RITES Draft CMP Table 2.34 reporting `837` printed vs. `838` computed ECS for Sadar—both figures are explicitly preserved rather than silently altered.
- **Strict City Isolation:** Comparative test cities (*Old Panvel, Vashi, Vasai, Jogeshwari*) never enter Nagpur production seeds.
