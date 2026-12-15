# SideLane Nagpur — Redesign Strategy (Phase C)

## 1. Core Strategic Direction: "Roadside Civic Utility"
Rather than a generic SaaS dashboard or booking marketplace, SideLane Nagpur's redesign adopts a **high-contrast roadside civic utility** aesthetic modeled directly on the `ui_01`–`ui_09` mockups and outdoor Indian PWA requirements:

1. **Driver-First Entry (`Module 1`):** When a commuter scans a street QR pole (`/?hub=ZONE-SIT&vehicle=2W`), they must see **zero admin clutter**. The mobile viewport prioritizes:
   - Compact `56px` header + floating Hub/Vehicle/Express/PUDO/Language controls.
   - Full-bleed Leaflet OpenStreetMap with **double-encoded price/status pills** (`P ₹5 · Free`, `P ₹10 Partner`, `15m Express`, `? Uncertain`).
   - **Sticky Rank #1 Bottom Sheet** above the fold on `360px`/`390px` mobile, with 1-tap `Navigate to Lane Entrance`, `I Parked Here (+1)`, `Details` drawer (landmark cue, width/footprint guard, flex-zone schedule, WhatsApp share), and `[Full / Blocked -> #2 Reroute]`.
2. **Complete Selfish-Utility & Trust Loop (`Module 1 + 2`):**
   - Checking in transitions cleanly to the **Active Parked & Rate Shield** view: live `2-Hr` (or `15m Express`) countdown timer, `Official NMC Rate Shield` (`₹5 / 2 hrs • ₹10 Daily Cap`), `Walk-Back Compass`, `Leaving Spot (-1)`, optional Search-Time feedback (`<2m`, `2-5m`, `>5m`), and a 2x2 Issue Grid (`Overcharging`, `Blocked_Encroached`, `Unsafe_Dark`, `Signage_Conflict`).
   - Honest `? Uncertain` state for stale lanes (`>30m` since last report) and `All 400m Full -> Expand to 800m / Overflow Lot` empty state.
3. **Focused Verifier PWA (`Module 2/3`):**
   - Clean segmented toggle between **Shopkeeper Overflow Brake** (4 giant `56px` tactile buttons: `OPEN`, `FILLING`, `FULL`, `BLOCKED`) and **Track-B Watchman Digital Pass** (live occupancy bar, `+1 Issue Pass` / `-1 Exit`, and `Your Share: ₹ earned today`).
4. **Unified Municipal & Ops Console (`Module 3 & 4`):**
   - Desktop sidebar (`Impact Overview`, `Circuit-Breaker & Admin Ops`, `Zone Analytics & Staff`, `QR Poster Studio`) with responsive mobile tab bar.
   - Real provenance badges (`Verified Actual Data`, `Historical Data (2017)`, `Estimated Data`, `DEMO_MODE`), SFpark `60–80%` healthy kerb target band, 3-Zone comparison table (`Sitabuldi`, `Dharampeth`, `Sadar`), `837 vs 838 ECS` RITES note, CSV export, and printable A3/A5 QR Pole Poster Studio.
5. **Full EN / मराठी / हिं Localization:**
   - Replace partial `appTitle`-only translation with a clean typed `i18n` dictionary covering all Driver, Verifier, Admin, and NMC labels in English, Marathi (`मराठी`), and Hindi (`हिन्दी`).
