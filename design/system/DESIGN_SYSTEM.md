# SideLane Nagpur — Unified Design System (Phase C)

## 1. Design Principles
1. **100,000-Lux Outdoor Sunlight Legibility:** No low-contrast gray-on-white text, no translucent glassmorphism over maps, no dark-mode-only traps. Minimum `7:1` contrast for primary text (`#0F172A` on `#F7F8FA`/`#FFFFFF`).
2. **Double-Encoded Status System:** Never rely on color alone. Every map pill, badge, and action pairs **color + icon + border + concise label**.
3. **One-Thumb Roadside Ergonomics:** Primary driver & shopkeeper actions are `48px–56px` tall with `>= 8px` gap and `touch-action: manipulation`.
4. **Honest Data Provenance:** Visually distinguish `NMC Authorized` / `Field Verified` / `Verified Actual Data` from `Remote_Screened`, `? Uncertain`, and `DEMO_MODE / Simulated`.

---

## 2. Color Tokens
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#EEF2F6` | App background, municipal console backdrop |
| `--surface-card` | `#FFFFFF` | Cards, bottom sheet, tables, inputs |
| `--surface-subtle` | `#F7F8FA` | Sidebar, panel headers, secondary containers |
| `--ink-primary` | `#0F172A` | Headings, primary copy, tabular numbers |
| `--ink-secondary` | `#475569` | Captions, metadata, walk distance |
| `--border-default` | `#CBD5E1` | Card & input borders (`1.5px`–`2px`) |
| `--brand-blue` | `#1D4ED8` | Primary navigation CTAs (`Navigate Entrance`), active filter pills |
| `--status-emerald` | `#059669` | Verified Public Available, `I Parked Here (+1)`, `OPEN` |
| `--status-teal` | `#0D9488` | Track-B Partner (`Owner_Authorized_Micro_Lot`) |
| `--status-amber` | `#D97706` | `15m Express`, `PUDO`, `FILLING`, Compact 4W warning |
| `--shield-gold` | `#FACC15` | Official NMC Rate Shield & Printable QR Pole Posters (`#0F172A` ink) |
| `--status-crimson` | `#DC2626` | `FULL`, `BLOCKED`, Circuit-Breaker Quarantine, `Unauthorized Fee` |
| `--status-slate` | `#64748B` | `? Uncertain` (>30m stale), Historical Data (2017) |

---

## 3. Typography & Tabular Hierarchy
- **Font Family:** `'Inter', 'Noto Sans Devanagari', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`
- **Scale:**
  - Page / Sheet Title: `18px–20px`, `font-weight: 800`, `letter-spacing: -0.02em`
  - Card Title: `15px–16px`, `font-weight: 700`
  - Body / Cue: `13px–14px`, `font-weight: 500`, `line-height: 1.45`
  - Metadata / Badge: `11px–12px`, `font-weight: 700`
  - KPI / Countdown Timer: `26px–32px`, `font-weight: 800`, `font-variant-numeric: tabular-nums`

---

## 4. Spacing, Radii, Elevation & Breakpoints
- **Spacing Scale:** `4px`, `8px`, `12px`, `16px`, `20px`, `24px`
- **Radii:** `8px` (buttons/inputs), `12px` (cards/panels), `16px` (mobile bottom sheet top corners), `9999px` (chips/badges/map pills)
- **Shadows:** Minimal civic elevation only on floating map controls & sticky bottom sheet (`0 8px 24px rgba(15, 23, 42, 0.12)`).
- **Responsive Breakpoints:**
  - `360px` / `390px`: Mobile-first full-bleed map + sticky bottom sheet (Driver); single-column stacked cards (Verifier/Admin/NMC).
  - `768px`: Tablet 2-column grid / compact top bar.
  - `1280px` / `1440px`: Desktop split-view (`440px` list + `1fr` map for Driver; `240px` left sidebar + multi-column KPI/GIS/Triage grid for Municipal Console).

---

## 5. Core Component Patterns
- **Top Navigation Shell:** Compact `56px` bar with brand mark, primary role switcher (`Driver` vs `Staff / NMC` drawer/tabs — clean, never wrapping into 3 rows on mobile), `DEMO_MODE` pill when active, and `EN | मराठी | हिं` segmented toggle.
- **Custom Leaflet Map Pills:** HTML `divIcon` pills showing icon + concise label (`P ₹5 · Free`, `P ₹10 Partner`, `15m Express`, `? Uncertain`) with `2px` border and active Rank #1 highlight.
- **Sticky Bottom Sheet (Mobile) / Left Rail (Desktop):** Rank #1 card immediately visible with Landmark Cue, Trust/Legal badges, Tariff Strip (`₹5 / 2 hrs • ₹10 Daily Cap • ₹100/mo Pass`), and 2 primary CTAs (`Navigate to Lane Entrance`, `I Parked Here (+1)`) + `[Full / Blocked -> #2 Reroute]`.
- **Official NMC Rate Shield:** High-contrast `#FACC15` gold card with `#0F172A` `2px` border, live `tabular-nums` countdown timer, Walk-Back Compass, Leaving Spot `(-1)`, and 2x2 Issue Reporting Grid.
