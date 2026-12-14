# SideLane Nagpur

Zero-hardware-first civic mobility platform for discovering, verifying, and routing drivers to Nagpur's hidden side-lane parking across **Sitabuldi**, **Dharampeth**, and **Sadar**.

## Stage 1 Quickstart (Backend + Core Engines)

```powershell
cd sidelane-nagpur\backend
.\.venv\Scripts\python.exe -m pytest -v
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

- Health check: `GET http://localhost:8000/health`
- Zones: `GET http://localhost:8000/api/v1/zones`
- Nearby Side-Lane Recommender: `GET http://localhost:8000/api/v1/parking/nearby?lat=21.1436&lon=79.0835`
