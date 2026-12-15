from datetime import datetime, timezone
import json
from pathlib import Path

from fastapi import APIRouter
from fastapi.responses import Response

from app.config import settings
from app.db.store import store

router = APIRouter(prefix="/api/v1/analytics", tags=["analytics"])
_REPO_ROOT = Path(__file__).resolve().parents[4]


@router.get("/zones")
def zone_analytics():
    now = datetime.now(timezone.utc)
    by_zone: dict[str, dict] = {}
    for loc in store.locations.values():
        z = loc.get("zone", "Unknown")
        entry = by_zone.setdefault(
            z,
            {
                "zone": z,
                "total_locations": 0,
                "active_locations": 0,
                "quarantined_locations": 0,
                "avg_suitability_score": 0.0,
                "_score_sum": 0,
            },
        )
        entry["total_locations"] += 1
        entry["_score_sum"] += int(loc.get("suitability_score", 0))
        blocked = loc.get("temporarily_blocked_until")
        if blocked is not None and blocked > now:
            entry["quarantined_locations"] += 1
        else:
            entry["active_locations"] += 1

    summaries = []
    for entry in by_zone.values():
        total = max(1, entry["total_locations"])
        entry["avg_suitability_score"] = round(entry.pop("_score_sum") / total, 1)
        summaries.append(entry)

    return {
        "demo_mode": settings.DEMO_MODE,
        "data_classification": "Simulated Data" if settings.DEMO_MODE else "Remote_Screened / Field_Verified",
        "sfpark_target_kerb_occupancy_pct": "60-80%",
        "sitabuldi_congestion_benchmark": "Rs 1,65,309/hr (Patni et al., 2017)",
        "total_occupancy_reports": len(store.occupancy_reports),
        "total_driver_events": len(store.entry_exit_events),
        "zones": summaries,
    }


@router.get("/impact")
def impact_analytics():
    now = datetime.now(timezone.utc)
    total_bays = sum(int(l.get("total_physical_capacity") or 12) for l in store.locations.values())
    active_bays = sum(
        int(l.get("total_physical_capacity") or 12)
        for l in store.locations.values()
        if not (l.get("temporarily_blocked_until") and l["temporarily_blocked_until"] > now)
    )
    kerb_metres_freed = round(active_bays * 2.2, 1)
    return {
        "demo_mode": settings.DEMO_MODE,
        "data_classification": "Simulated Data" if settings.DEMO_MODE else "Verified Actual Data",
        "sfpark_target_kerb_occupancy_pct": "60-80%",
        "active_side_lane_bays": active_bays,
        "total_candidate_bays": total_bays,
        "kerb_metres_freed_est": kerb_metres_freed,
        "total_diversions": len(store.entry_exit_events),
    }


@router.get("/export")
def export_zones_csv():
    data = zone_analytics()
    lines = ["zone,total_locations,active_locations,quarantined_locations,avg_suitability_score,data_classification"]
    for z in data["zones"]:
        lines.append(
            f"{z['zone']},{z['total_locations']},{z['active_locations']},{z['quarantined_locations']},{z['avg_suitability_score']},{data['data_classification']}"
        )
    csv_body = "\ufeff" + "\n".join(lines)
    return Response(
        content=csv_body,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=sidelane_nagpur_zones.csv"},
    )


@router.get("/gis")
def gis_map_layers():
    now = datetime.now(timezone.utc)
    lanes = []
    for loc in store.locations.values():
        lat = loc.get("entrance_latitude") or loc.get("latitude")
        lon = loc.get("entrance_longitude") or loc.get("longitude")
        if lat is None or lon is None:
            continue
        blocked = loc.get("temporarily_blocked_until")
        is_quarantined = bool(blocked is not None and blocked > now)
        lanes.append(
            {
                "parking_id": loc["parking_id"],
                "parking_name": loc["parking_name"],
                "zone": loc.get("zone", ""),
                "lat": float(lat),
                "lon": float(lon),
                "verification_status": loc.get("verification_status", "Remote_Screened"),
                "quarantined": is_quarantined,
            }
        )

    traffic_corridors = []
    for cand in (
        _REPO_ROOT / "Nagpur_Parking_Hotspots_And_Traffic.geojson",
        _REPO_ROOT.parent / "Nagpur_Parking_Hotspots_And_Traffic.geojson",
    ):
        if cand.is_file():
            try:
                gj = json.loads(cand.read_text(encoding="utf-8"))
                for feat in gj.get("features", [])[:150]:
                    geom = feat.get("geometry") or {}
                    if geom.get("type") == "LineString":
                        traffic_corridors.append(
                            {
                                "name": (feat.get("properties") or {}).get("name") or "Traffic Corridor",
                                "coordinates": [[c[1], c[0]] for c in geom.get("coordinates", []) if len(c) >= 2],
                            }
                        )
            except Exception:
                pass
            break

    return {"lanes": lanes, "traffic_corridors": traffic_corridors}
