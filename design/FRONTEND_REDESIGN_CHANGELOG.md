# SideLane Nagpur — Frontend Redesign Changelog

## Added
- `frontend/src/lib/i18n.ts`: Complete typed EN / मराठी / हिं localization dictionary.
- `frontend/src/components/ActiveParkedView.tsx`: Dedicated Active Check-In view with live `tabular-nums` 2-Hr/15m countdown timer, Official NMC Rate Shield, Walk-Back Compass, Leaving Spot `(-1)`, Quick Reroute to `#2`, Search-Time feedback (`< 2 min`, `2-5 min`, `> 5 min`), and 2x2 Issue Reporting Grid (`Overcharging`, `Blocked_Encroached`, `Unsafe_Dark`, `Signage_Conflict`).
- `frontend/src/components/LaneDetailModal.tsx`: Slide-up/modal drawer showing legal & verification provenance, physical width & `Compact 4W / Hatchback Only` footprint guard, Flex-Zone schedule, WhatsApp share, and Entrance Navigation / Park Here CTAs.
- `lucide-react` dependency for consistent `2px` stroke civic icons.
- `design/` documentation suite (`REFERENCE_ANALYSIS.md`, `EXISTING_UI_AUDIT.md`, `DESIGN_SYSTEM.md`, `REDESIGN_STRATEGY.md`, `SCREEN_COMPONENT_INVENTORY.xlsx`, `ASSET_REGISTER.md`, `REDESIGN_VISUAL_REVIEW_01..03.md`, `FRONTEND_REDESIGN_CHANGELOG.md`, `FRONTEND_REDESIGN_FINAL_REPORT.md`, and before/after screenshots).

## Changed
- `frontend/index.html`: Added `Inter` + `Noto Sans Devanagari` fonts, `#0F172A` theme-color, and inline SVG favicon.
- `frontend/src/styles.css`: Complete high-contrast (`100,000 lux`) CSS token system, compact `56px` header, full-bleed mobile map + sticky Rank #1 bottom sheet, custom Leaflet `sl-pill` markers, `56px` Overflow Brake buttons, and Municipal Console sidebar layout.
- `frontend/src/App.tsx`: Replaced 5-button wrapping nav with clean 3-mode navigation (`Find Parking`, `Shopkeeper / Watchman`, `NMC & Admin`), segmented `EN | मराठी | हिं` switcher, mobile drawer, and Municipal Console sidebar (`NMC Impact`, `Circuit-Breaker & Ops`, `QR Poster Studio`).
- `frontend/src/pages/DriverMapPage.tsx`: Interactive `15m Express` & `PUDO 5m` filters, custom Leaflet `divIcon` price/status pills, Re-center button, mobile sticky Rank #1 sheet, `800m` search expansion empty state, and `Offline` / `DEMO_MODE` banners.
- `frontend/src/pages/VerifierPage.tsx`: Segmented `Shopkeeper Overflow Brake` and `Track-B Watchman Digital Pass` modes with live occupancy progress bar and `-1 Vehicle Exit`.
- `frontend/src/pages/NmcDashboard.tsx`: Added provenance legend, `SFpark 60-80%` target band indicator, 3-zone comparison table with utilization bars, `837 vs 838 ECS` audit note, and working UTF-8 CSV export.
- `frontend/src/pages/AdminOpsPage.tsx`: Added queue filter chips (`All`, `Quarantined`, `Complaints`) and structured alert cards.
- `frontend/src/pages/QrPosterPage.tsx`: Polished printable A3/A5 QR poster layout inside Municipal Console.
