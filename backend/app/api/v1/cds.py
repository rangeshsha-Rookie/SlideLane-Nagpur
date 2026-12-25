from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Query

from app.config import settings
from app.db.store import store
from app.services.recommender import rank_parking_candidates

router = APIRouter(prefix="/api/v1/cds", tags=["omf-cds"])


@router.get("/curbs")
def get_cds_curbs(
    zone: Optional[str] = Query(default=None, description="Optional zone filter (Sitabuldi, Dharampeth, Sadar)"),
    limit: int = Query(default=50, ge=1, le=200),
):
    """Open Mobility Foundation (OMF) Curb Data Specification (CDS) live curbs feed."""
    if not store.locations:
        store.reset(demo_mode=settings.DEMO_MODE)

    now = datetime.now(timezone.utc)
    curbs = []
    for loc in store.locations.values():
        if loc.get("placeholder_flag"):
            continue
        if zone and zone.lower() not in str(loc.get("zone", "")).lower():
            continue
        lat = loc.get("entrance_latitude")
        lon = loc.get("entrance_longitude")
        if lat is None or lon is None:
            continue
        blocked_until = loc.get("temporarily_blocked_until")
        is_quarantined = bool(blocked_until is not None and blocked_until > now)
        avail = float(loc.get("availability_score", 0.6))
        occ_pct = round(max(0.0, min(100.0, (1.0 - avail) * 100.0)), 1)
        curbs.append(
            {
                "curb_zone_id": loc["parking_id"],
                "name": loc["parking_name"],
                "zone": loc.get("zone"),
                "geometry": {"type": "Point", "coordinates": [float(lon), float(lat)]},
                "curb_policy": {
                    "mode": loc.get("curb_use_mode") or "PARKING",
                    "allowed_vehicles": loc.get("allowed_vehicle_types") or ["2W", "4W"],
                    "legal_status": loc.get("legal_status"),
                    "verification_status": loc.get("verification_status"),
                },
                "capacity": loc.get("total_physical_capacity") or 15,
                "live_occupancy_pct": occ_pct,
                "quarantined": is_quarantined,
                "last_updated_utc": now.isoformat(),
            }
        )
    return {
        "cds_version": "1.0-nagpur",
        "generated_at_utc": now.isoformat(),
        "count": len(curbs[:limit]),
        "curbs": curbs[:limit],
    }


@router.get("/metrics")
def get_cds_metrics():
    """OMF CDS zone-level curb utilization and SFPark 60-80% target band metrics."""
    if not store.locations:
        store.reset(demo_mode=settings.DEMO_MODE)

    now = datetime.now(timezone.utc)
    by_zone: dict[str, dict] = {}
    for loc in store.locations.values():
        if loc.get("placeholder_flag"):
            continue
        z = str(loc.get("zone") or "Sitabuldi")
        bucket = by_zone.setdefault(
            z,
            {"zone": z, "total_curbs": 0, "field_verified_curbs": 0, "quarantined_curbs": 0, "occ_sum": 0.0},
        )
        bucket["total_curbs"] += 1
        if loc.get("verification_status") == "Field_Verified":
            bucket["field_verified_curbs"] += 1
        blocked_until = loc.get("temporarily_blocked_until")
        if blocked_until is not None and blocked_until > now:
            bucket["quarantined_curbs"] += 1
        avail = float(loc.get("availability_score", 0.6))
        bucket["occ_sum"] += max(0.0, min(100.0, (1.0 - avail) * 100.0))

    metrics = []
    for b in by_zone.values():
        cnt = max(1, b["total_curbs"])
        avg_occ = round(b["occ_sum"] / cnt, 1)
        metrics.append(
            {
                "zone": b["zone"],
                "total_curbs": b["total_curbs"],
                "field_verified_curbs": b["field_verified_curbs"],
                "quarantined_curbs": b["quarantined_curbs"],
                "avg_occupancy_pct": avg_occ,
                "sfpark_band_status": "OPTIMAL_60_80" if 60.0 <= avg_occ <= 80.0 else ("UNDERUTILIZED" if avg_occ < 60.0 else "SATURATED_CASCADE_METRO"),
            }
        )
    return {"cds_version": "1.0-nagpur", "generated_at_utc": now.isoformat(), "zones": metrics}
