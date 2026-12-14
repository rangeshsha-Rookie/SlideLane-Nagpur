---
title: SideLane Nagpur — Figma Prototype & Manual Polish Guide
tags:
  - sidelane-nagpur
  - figma
  - design-system
  - prototype
aliases:
  - Figma Handover Guide
status: prototype-ready
figma_url: https://www.figma.com/design/gm3rZTilnTIdP4446eNaKA
---

# SideLane Nagpur — Figma Prototype & Manual Polish Guide

> [!success] Built & Ready in Figma
> Live Prototype & Design System: [SideLane Nagpur — Prototype & Design System (v2.2)](https://www.figma.com/design/gm3rZTilnTIdP4446eNaKA)
> Related Docs: [[SideLane_Nagpur_PRD_v2.1]], [[SideLane_Nagpur_Codex_Handover_Blueprint_v2.1]], [[SideLane_Nagpur_UI_UX_Simulation_Blueprint]]

---

## 1. What AI Already Built Inside Figma

- [x] **Foundations (`Foundations` page):** `spacing` (`13`), `radius` (`9`), `Core Colors` (`126`), `Color System` (`95` semantic aliases with **Light & Dark modes**), `26` `Plus Jakarta Sans` Text Styles (+ `Anek Devanagari` fallback for Marathi `मराठी` labels), and live bound token specimen sheet.
- [x] **Components (`Components` page):** `12` SVG icons (`1.75px` stroke), **`Button` (`5×5 = 25` variants)**, `Badge` (`6`), `FilterChip` (`4`), `Input` (`5`), and `MapPin` (`5`).
- [x] **Screens (`Screens` page — `17` frames, `196` component instances):** `12` Light-Mode Mobile screens (`1A`, `1B`, `1C`, `1D`, `2A`, `2B`, `2C`, `3A`, `3B`, `5A`, `5B`, `5C`), `1` Dark Mode validation screen (`1A Dark Mode`), and `4` Desktop NMC Console screens (`4A` with Pre/Post chart + GIS map, `4B` Complaint & Circuit-Breaker Triage, `4C` 3-Zone Analytics + Staff Users, `6A` Add Lane & QR Poster Studio).
- [x] **Prototype Flows:** `48` `Smart Animate` (`500ms`, `cubic-bezier(0.22, 1, 0.36, 1)`) click transitions interconnecting all `17` Mobile and Desktop screens.

---

## 2. Quick 10-Minute Manual Polish Inside Figma (Things AI Cannot Click)

> [!tip] Why Manual Steps?
> Figma community plugins (`Figmap`/`Mapsicle`, `QR Code Generator`, `Autoflow`, `Phosphor Icons`) run inside Figma's desktop/browser plugin UI and cannot be triggered from external MCP scripts.

- [ ] **Step 1 — Drop Real Nagpur Map Tiles (`Figmap` / `Mapsicle`):**
  1. Open `Screens` page $\rightarrow$ select `OSM Sitabuldi Map Canvas` inside `Screen 1A` (and `Sitabuldi GIS Map Panel` inside `Screen 4A`).
  2. Run your **Figmap** (or **Mapsicle**) plugin $\rightarrow$ search **`Sitabuldi, Nagpur`** $\rightarrow$ insert map image as the background fill behind the `MapPin` layers.
- [ ] **Step 2 — Generate Real Scannable QR Code (`QR Code Generator`):**
  1. Go to `Screen 6A` $\rightarrow$ `Live Street Poster Preview` $\rightarrow$ `QR Code Matrix`.
  2. Run **QR Code Generator** plugin $\rightarrow$ enter `https://sidelane.app/sit` $\rightarrow$ drop the crisp QR vector/image inside `QR Code Matrix`.
- [ ] **Step 3 — Add Real Street Photos (When Field Survey Runs):**
  1. Select `Entrance Photo Slot` in `Screen 1A` $\rightarrow$ press `Ctrl+Shift+K` (`Place Image`) $\rightarrow$ pick a real Sitabuldi side-lane mouth photo.
- [ ] **Step 4 — Draw Flow Arrows for Presentation (`Autoflow`, Optional):**
  1. Run **Autoflow** plugin on `Screens` page $\rightarrow$ Shift-click CTA buttons to destination frames to visualize the user journey for judges.
- [ ] **Step 5 — Re-bind Any Copied Kit Components (`Untitled UI Free` / `Flowbite Free`):**
  1. Only copy extra modal/table parts if needed $\rightarrow$ swap fills/text to `Color System` variables and `Plus Jakarta Sans` styles so Light/Dark modes stay synced.

---

## 3. Prototype Presentation Shortcuts

- Press **`Present` (▶)** on the `Screens` page and switch between the 3 flows in the left sidebar:
  1. `Driver Discovery Flow (Mobile)`
  2. `Shopkeeper & Watchman Flow (Mobile)`
  3. `NMC & Traffic Police Console (Desktop)`
