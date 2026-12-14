import csv
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.services.recommender import rank_parking_candidates

app = FastAPI(title=settings.APP_NAME, version=settings.APP_VERSION)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

REPO_ROOT = Path(__file__).resolve().parents[2]
SEEDS_DIR = REPO_ROOT / "data" / "seeds_v2"


def _load_staging_candidates() -> list[dict]:
    path = SEEDS_DIR / "SideLane_Nagpur_Top80_Remote_Screened_Staging.csv"
    if not path.exists():
        return []
    out = []
    with path.open(encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            mode = r.get("recommended_vehicle_mode", "2W_And_Compact_4W")
            allowed = ["2W"] if mode == "2W_Only" else ["2W", "4W"]
            out.append(
                {
                    "parking_id": r["candidate_id"],
                    "parking_name": r["road_name"],
                    "zone": r["zone"],
                    "parking_type": "On_Street_Side_Lane",
                    "verification_status": r["verification_status"],
                    "legal_status": "Source_Supported_Legal",
                    "allowed_vehicle_types": allowed,
                    "entrance_latitude": float(r["entrance_latitude"]),
                    "entrance_longitude": float(r["entrance_longitude"]),
                    "suitability_score": int(r["suitability_score"]),
                    "availability_score": min(1.0, int(r["suitability_score"]) / 100.0),
                    "local_streetview_front": r.get("local_streetview_front", ""),
                    "data_classification": "Simulated Data" if settings.DEMO_MODE else "Remote_Screened",
                }
            )
    return out


@app.get("/health")
def health():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "demo_mode": settings.DEMO_MODE,
    }


@app.get("/api/v1/zones")
def list_zones():
    zpath = SEEDS_DIR / "Nagpur_Parking_Zones_v2.csv"
    if not zpath.exists():
        return {"zones": []}
    with zpath.open(encoding="utf-8-sig") as f:
        zones = list(csv.DictReader(f))
    return {"count": len(zones), "zones": zones}


@app.get("/api/v1/parking/nearby")
def nearby_parking(
    lat: float = Query(..., description="User latitude"),
    lon: float = Query(..., description="User longitude"),
    vehicle: str = Query("2W", pattern="^(2W|4W)$"),
    max_walk_m: float = Query(400.0, ge=50.0, le=2000.0),
    limit: int = Query(10, ge=1, le=50),
):
    candidates = _load_staging_candidates()
    ranked = rank_parking_candidates(
        candidates,
        user_lat=lat,
        user_lon=lon,
        vehicle_type=vehicle,
        max_walk_m=max_walk_m,
        include_remote_screened_demo=settings.DEMO_MODE,
    )
    return {
        "demo_mode": settings.DEMO_MODE,
        "count": len(ranked[:limit]),
        "results": ranked[:limit],
    }
