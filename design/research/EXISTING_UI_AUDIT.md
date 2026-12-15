# SideLane Nagpur — Existing Website Design Audit (Phase B)

**Audited Target:** `https://slidelane-nagpur.rangeshsha.workers.dev/` & local `e:\Downloads\project\sidelane-nagpur\frontend\src`  
**Before Screenshots:**
- `design/screenshots/before/deployed_desktop_1440.png`
- `design/screenshots/before/deployed_mobile_390.png`  
**Console Errors Observed:** `0` (`[]`)

---

## 1. What Already Works Well
- **Functional FastAPI + Leaflet Integration:** `DriverMapPage.tsx` fetches live candidates from `/api/v1/parking/nearby`, renders OpenStreetMap tiles via Leaflet, and connects to `/ws/occupancy/{zone_id}`.
- **Core Driver Utility Loop Present:** `I Parked Here (+1)`, `Leaving Spot (-1)`, `Walk-Back Compass`, `Full / Blocked — Show #2`, and `localStorage` offline cache (`offlineCache.ts`) are wired.
- **High-Contrast Intent:** Uses `#0F172A` text on `#F7F8FA`/`#FFFFFF` with `44px` minimum button heights and `touch-action: manipulation`.
- **Zero Console Errors:** Deployed bundle loads cleanly with working API responses.

---

## 2. Critical Visual & UX Weaknesses Identified
1. **Mobile Navigation Bloat (`390px`):** All 5 role tabs (`Driver Map`, `Shopkeeper / Attendant`, `Admin Ops`, `NMC Dashboard`, `QR Poster Studio`) + language selector stack into 3 rows of buttons, consuming ~180px of vertical space and exposing internal municipal/admin tools to drivers arriving via street QR codes.
2. **Driver Map Below-the-Fold Problem (`390px`):** On mobile, the map is a 340px box and the Rank #1 card (`Navigate Entrance`, `I Parked Here (+1)`) is pushed below the fold, requiring scrolling on a roadside.
3. **Uninformative Map Markers:** Leaflet uses plain blue/green `circleMarker` dots instead of double-encoded price/status pills (`P ₹5 · Free`, `P ₹10 Partner`, `15m Express`, `? Uncertain`).
4. **Non-Interactive Filter Badges:** `15m Express` and `PUDO 5m` are static `<span>` tags rather than interactive filters.
5. **Missing Core Driver States:**
   - No Lane Detail drawer (landmark cue, entrance/width/lighting info, flex-zone schedule, footprint guard, WhatsApp share).
   - No dedicated Active Parked Rate Shield view (live 2-hr / 15-min countdown, search-time feedback `<2m / 2-5m / >5m`, 2x2 issue reporting grid).
   - No honest `? Uncertain` stale-state badge or `All 400m Full -> Expand to 800m / Overflow Lot` empty state.
6. **Incomplete Localization:** `App.tsx` only reads `appTitle` from `/locales/{lang}.json`; page UI strings remain hardcoded in English.
7. **Admin & NMC Dashboard Gaps:** `AdminOpsPage` is a plain list without resolution actions or lane/user management; `NmcDashboard` lacks a 3-zone comparison table, `60–80%` SFpark target band visualization, provenance badges, and CSV export.
8. **Verifier UX:** Mixes Shopkeeper 4-button Overflow Brake and Track-B Watchman Digital Pass without clear mode switching or occupancy progress bar.

---

## 3. Keep vs. Redesign Summary
- **Preserve:** React 18 + Vite + Leaflet/OSM + FastAPI contracts (`api.ts`, `websocket.ts`, `offlineCache.ts`), zero-login driver entry (`?hub=ZONE-*&vehicle=*`), Verified/Estimated/Simulated distinction, entrance-based Google Maps navigation.
- **Redesign:** Navigation shell (clean Driver-first top bar + discreet Staff/Municipal switcher or modal/drawer), full-bleed mobile map + sticky Rank #1 bottom sheet, custom Leaflet pill markers, complete Driver Active Parked & Reroute/Issue views, segmented Verifier modes, unified Municipal Console sidebar (Impact Overview, Circuit-Breaker Triage, Zone Analytics, Add Lane/Audit, QR Poster Studio), and full EN/HI/MR translations.
