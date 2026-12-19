# Changelog

All notable milestones of **SideLane Nagpur** are documented here.

## [v2.2.0] — Current Production & Hackathon Release

### Added & Upgraded
- **3-State Google-Maps Mobile Bottom Sheet (`1fc45a8`):** Smooth `Minimized ↔ Peek/Split ↔ Expanded` draggable sheet on mobile with map-tap auto-collapse and non-overlapping floating controls.
- **IST Flex-Zones & Time-Slot Rules (`72b35d0`):** Support for `15m Express`, `5m PUDO`, and `Loading / Zepto` morning bays converting to evening 2W parking.
- **Partner Sign-Up & One-Time PIN Flow (`72b35d0`):** Self-service Shopkeeper/Watchman onboarding queue (`Pending Field Audit`), Admin approval issuing temporary PINs, and live Watchman Digital Pass revenue/share tracking.
- **Full `asyncpg` + PostGIS Persistence (`c0aea10`):** 18 PostgreSQL/PostGIS tables, GIST spatial indexes, Nagpur bounding-box guard, automatic seed hydration, and immutable `audit_logs`.
- **NMC Impact GIS & QR Poster Studio (`e5e972d`):** Interactive Leaflet GIS corridors, SFPark `60–80%` target band, UTF-8 CSV export, and multilingual (`EN`/`मराठी`/`हिन्दी`) A3/A5/Gate QR downloads (`PNG`/`JPG`/`SVG`/`PDF`).
- **Out-of-City GPS Guard (`34574c2`):** Separates User GPS from Selected Destination and Search Area (`250m`/`650m`/`1km`).
- **Engineering Docs & CI:** Added `ENGINEERING_JOURNEY_AND_GROUND_ROLLOUT.md`, GitHub Actions CI, MkDocs Pages configuration, `CONTRIBUTING.md`, and `SECURITY.md`.
