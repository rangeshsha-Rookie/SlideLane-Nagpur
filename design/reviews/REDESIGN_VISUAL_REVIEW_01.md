# Redesign Visual Review — Iteration 01 (Phase G / H)

**Screenshots Reviewed:** `design/screenshots/iter01/01_driver_desktop_1440.png` .. `11_qr_studio_1440.png`  
**Viewports Checked:** `1440px`, `1280px`, `768px`, `390px`, `360px` (`EN` & `मराठी`)  
**Horizontal Overflow:** `0px` across all 5 viewports.

---

## 1. Visual & Functional Problems Identified
1. **Desktop Header Duplicate Menu Button (`1440px`, `1280px`):** `.btn { display: inline-flex; }` overrode `.mobile-menu-btn { display: none; }`, causing the `Staff / NMC` hamburger button to appear next to the desktop tabs.
2. **Mobile Header Clipping (`390px`, `360px`):** In `04_driver_mobile_390.png` and `05_driver_mobile_360_mr.png`, the `हिं` option in `.lang-segmented` was partially clipped, `.brand-text` truncated (`SideLane N...`), and `Staff / NMC` wrapped onto two lines.
3. **Mobile Leaflet Zoom Control Hidden (`390px`, `360px`):** The floating mobile hub selector and filter chips overlapped `.leaflet-top.leaflet-left` zoom buttons.
4. **Local Preview CORS Block (`localhost:4173` -> `:8000`):** Vite preview on `:4173` was blocked by FastAPI CORS policy, forcing the app into Offline Fallback mode instead of showing live Rank #1 cards, custom map pills, and NMC analytics.

---

## 2. Planned Corrections for Iteration 02
- **Files Affected:** `frontend/src/styles.css`, `frontend/src/App.tsx`, and local Vite port (`5173`) / `backend/app/main.py` CORS check.
- **Changes:**
  1. Hide `.mobile-menu-btn` on desktop (`@media (min-width: 821px)`) with higher specificity.
  2. Tighten mobile header spacing (`360px`–`480px`), prevent `हिं` clipping, and keep `Staff` button single-line (`white-space: nowrap`).
  3. Offset `.leaflet-top` on mobile (`top: 98px`) so `+ / -` zoom controls sit cleanly below the floating filter chips.
  4. Verify live API data on `:5173` (and allow `:4173` in CORS if needed) so Iteration 02 captures real populated Rank #1 cards, custom map pills, Active Rate Shield, Verifier, and NMC Impact tables.
