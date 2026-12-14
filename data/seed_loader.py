import csv
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[1]
SEEDS_DIR = REPO_ROOT / "data" / "seeds_v2"


def load_zones() -> list[dict[str, Any]]:
    path = SEEDS_DIR / "Nagpur_Parking_Zones_v2.csv"
    if not path.exists():
        return []
    with path.open(encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def load_tariffs() -> list[dict[str, Any]]:
    path = SEEDS_DIR / "Nagpur_Parking_Tariffs_v2.csv"
    if not path.exists():
        return []
    with path.open(encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def load_parking_locations(demo_mode: bool = True) -> list[dict[str, Any]]:
    """Idempotent seed loader skipping placeholder rows and keeping Remote_Screened separate."""
    locations: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    # 1. Load Top-80 Remote_Screened side-lane candidates (with entrance coords)
    staging_path = SEEDS_DIR / "SideLane_Nagpur_Top80_Remote_Screened_Staging.csv"
    if staging_path.exists():
        with staging_path.open(encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                pid = r["candidate_id"]
                if pid in seen_ids:
                    continue
                seen_ids.add(pid)
                mode = r.get("recommended_vehicle_mode", "2W_And_Compact_4W")
                allowed = ["2W"] if mode == "2W_Only" else ["2W", "4W"]
                score = int(r.get("suitability_score") or 75)
                locations.append(
                    {
                        "parking_id": pid,
                        "parking_name": r["road_name"],
                        "zone": r["zone"],
                        "parking_type": "On_Street_Side_Lane",
                        "verification_status": r.get("verification_status", "Remote_Screened"),
                        "legal_status": "Source_Supported_Legal",
                        "allowed_vehicle_types": allowed,
                        "total_physical_capacity": 12 if mode == "2W_Only" else 20,
                        "entrance_latitude": float(r["entrance_latitude"]),
                        "entrance_longitude": float(r["entrance_longitude"]),
                        "centroid_latitude": float(r["centroid_latitude"]),
                        "centroid_longitude": float(r["centroid_longitude"]),
                        "road_width_estimate_m": float(r.get("road_width_estimate_m") or 7.0),
                        "lighting_proxy": r.get("lighting_proxy", "Needs_Night_Check"),
                        "nearby_pois": r.get("nearby_pois", ""),
                        "local_streetview_front": r.get("local_streetview_front", ""),
                        "local_streetview_side": r.get("local_streetview_side", ""),
                        "suitability_score": score,
                        "availability_score": min(1.0, score / 100.0),
                        "temporarily_blocked_until": None,
                        "placeholder_flag": False,
                        "data_classification": "Simulated Data" if demo_mode else "Remote_Screened",
                    }
                )

    # 2. Load canonical Nagpur_Parking_Master_v2.csv (skips placeholders & uncoorded rows for spatial ranking)
    master_path = SEEDS_DIR / "Nagpur_Parking_Master_v2.csv"
    if master_path.exists():
        with master_path.open(encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                pid = r["parking_id"]
                if pid in seen_ids:
                    continue
                if str(r.get("placeholder_flag", "")).lower() == "true":
                    continue
                if "CAND" in pid and not r.get("latitude"):
                    continue
                seen_ids.add(pid)
                lat = float(r["latitude"]) if r.get("latitude") else None
                lon = float(r["longitude"]) if r.get("longitude") else None
                cap = int(r["total_physical_capacity"]) if r.get("total_physical_capacity") else None
                locations.append(
                    {
                        "parking_id": pid,
                        "parking_name": r["parking_name"],
                        "zone": r["zone_id"],
                        "parking_type": r["parking_type"],
                        "verification_status": r["verification_status"],
                        "legal_status": r["legal_status"],
                        "allowed_vehicle_types": [v.strip() for v in r.get("allowed_vehicle_types", "2W,4W").split(",") if v.strip()],
                        "total_physical_capacity": cap,
                        "entrance_latitude": lat,
                        "entrance_longitude": lon,
                        "suitability_score": 85,
                        "availability_score": 0.7,
                        "temporarily_blocked_until": None,
                        "placeholder_flag": False,
                        "data_classification": r.get("data_classification", "Verified Actual Data"),
                    }
                )

    return locations
