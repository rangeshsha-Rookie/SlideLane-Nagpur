# API & RBAC Reference

The FastAPI backend exposes versioned REST endpoints under `/api/v1` and real-time WebSocket updates under `/ws`. Live interactive documentation is served at [`/docs`](https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/docs) and [`/redoc`](https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/redoc).

---

## 1. Authentication & Role Scopes

| Role | Token Requirement | Permitted Operations |
| :--- | :--- | :--- |
| **Driver (Public)** | None (Zero-PII) | Discover zones/lanes, view details, submit anonymous check-ins, complaints & feedback |
| `shopkeeper` | Bearer JWT | Update Overflow Brake (`OPEN`/`FILLING`/`FULL`/`BLOCKED`) for scoped zone |
| `watchman` | Bearer JWT | Issue/exit Track-B digital passes (`₹5`/`₹10`/`₹20`) & read pass summary |
| `verifier` | Bearer JWT | Field-audit approvals, quarantine triage, partner onboarding review |
| `admin` | Bearer JWT | Full operational access: Geo Guard lane creation, staff accounts, audit logs, feedback triage |

Unauthorized requests return `401 Unauthorized` or `403 Forbidden`.

---

## 2. Endpoint Directory

### Health & Discovery
- `GET /health` — Service & database readiness status
- `GET /api/v1/zones` — Pilot corridor metadata (`ZONE-SIT`, `ZONE-DHA`, `ZONE-SAD`)
- `GET /api/v1/parking/nearby` — Ranked side-lane discovery (`lat`, `lon`, `vehicle`, `max_walk_m`, `hour_ist`, `quick_mode`)
- `GET /api/v1/parking/{parking_id}` — Full lane details, specs, street-view photos, and schedule

### Live Occupancy & Events
- `POST /api/v1/occupancy/report` — Shopkeeper / Verifier status update
- `POST /api/v1/occupancy/events` — Driver `CHECK_IN` / `EXIT` or Watchman pass issuance (`pass_issued_inr`)
- `GET /api/v1/occupancy/watchman-summary` — Real-time pass count, revenue, and 50% watchman share
- `WS /ws/occupancy/{zone_id}` — Live zone occupancy broadcast stream

### Complaints, Feedback & Partner Onboarding
- `GET /api/v1/complaints` — List complaints and quarantined lanes (`admin` / `verifier`)
- `POST /api/v1/complaints` — Submit `Blocked_Encroached`, `Unsafe_Dark`, `Unauthorized_Fee`, or `Wrong_Signage`
- `PATCH /api/v1/complaints/{complaint_id}` — Resolve or dismiss complaint (`admin` / `verifier`)
- `POST /api/v1/feedback` · `GET /api/v1/feedback` — Citizen lane suggestions & helpline support queue

### Staff Auth & Field Verification
- `POST /api/v1/auth/login` · `GET /api/v1/auth/me` — JWT login & session inspection
- `POST /api/v1/auth/partner-signup` · `GET /api/v1/auth/partner-requests` · `POST /api/v1/auth/partner-requests/{id}/decision` — Partner onboarding & one-time PIN issuance
- `POST /api/v1/auth/users` · `GET /api/v1/auth/users` — Admin staff provisioning
- `POST /api/v1/verification/{parking_id}/audit` — Field-audit status transition
- `POST /api/v1/verification/parking` — Geo-guarded new surveyed lane insertion
- `GET /api/v1/verification/audit-logs` — Immutable operational audit trail

### NMC Impact Analytics & GIS
- `GET /api/v1/analytics/zones` — Zone coverage, active vs. quarantined bays, suitability scores
- `GET /api/v1/analytics/impact` — Kerb metres freed, check-ins, and SFPark band metrics
- `GET /api/v1/analytics/gis` — Geo-coordinates for verified/screened/quarantined lanes & traffic corridors
- `GET /api/v1/analytics/export` — Downloadable UTF-8 CSV report

---

## 3. Request & Response Examples

### Discover Nearby Side-Lanes

```bash
curl "https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/api/v1/parking/nearby?lat=21.1436&lon=79.0835&vehicle=2W&max_walk_m=650"
```

```json
{
  "zone": "ZONE-SIT",
  "count": 7,
  "results": [
    {
      "parking_id": "SL-CAND-015",
      "parking_name": "Unnamed Residential Road (near Dik Hospital)",
      "verification_status": "Remote_Screened",
      "occupancy_state": "Available",
      "walking_distance_m": 249.6,
      "walk_back_minutes": 3.5,
      "uses_hourly_prior": false
    }
  ]
}
```

### Issue a Track-B Watchman Digital Pass (`JWT Required`)

```bash
curl -X POST "https://sidelane-nagpur-api-f747f6a27835.herokuapp.com/api/v1/occupancy/events" \
  -H "Content-Type: application/json" \
  -d '{"parking_id":"SL-CAND-004","event_type":"CHECK_IN","vehicle_type":"4W","session_token":"pass-101","pass_issued_inr":10}'
```

### Standard Error Codes

| Status | Meaning | Common Cause |
| :--- | :--- | :--- |
| `401` | Unauthorized | Missing or expired staff Bearer JWT |
| `403` | Forbidden | Role lacks permission (e.g., `shopkeeper` calling `/verification/parking`) |
| `422` | Unprocessable Entity | Geo Guard bbox violation or invalid payload field |
| `429` | Too Many Requests | Same `(session_hash, parking_id)` reported within `15m` cooldown |
