# SideLane Nagpur

**Zero-Hardware Side-Lane Parking & Dynamic Curb Diversion for Indian Commercial Arteries**

SideLane Nagpur is a civic mobility platform designed to clear main-road congestion in high-density market corridors—starting with **Sitabuldi (`ZONE-SIT`)**, **Dharampeth (`ZONE-DHA`)**, and **Sadar (`ZONE-SAD`)** in Nagpur—by diverting two-wheelers, compact four-wheelers, and quick-stop vehicles into verified side lanes and partner compounds without street sensors or mandatory app installs.

---

## Live Services

| Surface | URL | Purpose |
| :--- | :--- | :--- |
| **Driver & Staff PWA** | [`slidelane-nagpur.rangeshsha.workers.dev`](https://slidelane-nagpur.rangeshsha.workers.dev) | Zero-login driver map (`EN`/`मराठी`/`हिं`), Shopkeeper/Watchman portal, NMC Console & QR Studio |
| **Backend API (Health)** | [`sidelane-nagpur-api-f747f6a27835.herokuapp.com/health`](https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/health) | FastAPI + WebSocket service backed by Supabase PostGIS |
| **Swagger API Docs** | [`/docs`](https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/docs) | Interactive OpenAPI 3.1 endpoint explorer |
| **ReDoc API Docs** | [`/redoc`](https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/redoc) | Clean printable API specification |

---

## Documentation Sections

- **[Why SideLane & Design Decisions](why-sidelane.md):** Nagpur congestion context, Architecture Decision Records (ADRs), and data provenance.
- **[Getting Started & Deployment](getting-started.md):** Local Python/Vite setup, Docker Compose + PostGIS, cloud deployment, and environment variables.
- **[Architecture & Database](architecture.md):** 4-module signal stack, WebSocket live sync, 18-table PostGIS schema, Geo Guard, and Zero-PII security.
- **[OMF CDS & Data Dictionary](data-dictionary.md):** Open Mobility Foundation `Curbs / Events / Metrics` mapping, ENUMs, and PostGIS tables.
- **[Engines & Trust Rules](algorithms.md):** Exponential occupancy decay, `? Uncertain` transparency, weighted trust, `2h` auto-quarantine, and side-lane-first ranking.
- **[API & RBAC Reference](api-reference.md):** Full endpoint directory, `curl`/JSON examples, and error codes.
- **[Field Operations & Rollout](field-operations.md):** Dataset verification pipeline, Shopkeeper & Watchman SOPs, Pre-Choke QR signage, and 3-phase Nagpur deployment.
- **[Troubleshooting & Edge Cases](troubleshooting.md):** Out-of-city GPS behavior, offline fallback, `2h` quarantine recovery, and `DEMO_MODE` cutover.
