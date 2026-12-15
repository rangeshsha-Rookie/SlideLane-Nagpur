# SideLane Nagpur — Asset & Dependency Register (Phase E)

| Asset / Library | Type | Source / License | Usage in Redesign | Status |
| :--- | :--- | :--- | :--- | :--- |
| `lucide-react` | Icon library | npm (`ISC` license) | Consistent `2px` stroke icons paired with EN/HI/MR labels across all 4 modules (`Navigation`, `ShieldCheck`, `AlertTriangle`, `Clock`, `Bike`, `Car`, `QrCode`, `Download`, `MapPin`, `CheckCircle2`, etc.) | Install in `frontend` |
| `leaflet` (`^1.9.4`) | Map engine | Existing (`BSD-2-Clause`) | OpenStreetMap raster tiles, custom `L.divIcon` price/status pills, Rank #1 highlight, zoom/recenter controls | Existing (Preserved) |
| `Inter` + `Noto Sans Devanagari` | Typography | Google Fonts / System fallback (`OFL-1.1`) | High-legibility outdoor sans-serif + crisp Devanagari script for `मराठी` and `हिन्दी` | CSS `@import` + system fallback |
| `en.json`, `hi.json`, `mr.json` + typed `i18n.ts` | Localization | Existing + expanded | Complete EN / मराठी / हिं UI translations | Expand existing |
| `api.qrserver.com` QR API (with SVG fallback) | QR Code generation | Existing in `QrPosterPage.tsx` | Printable A3 Pole Board & A5 Counter Standee QR posters | Existing (Preserved) |
| OSM & Street View Metadata | Location data | FastAPI `/api/v1/*` | Real candidate coordinates, widths, scores, and provenance tags | Existing (Preserved) |
