from datetime import datetime, timezone

from fastapi import APIRouter

from app.config import settings
from app.db.store import store

router = APIRouter(prefix="/api/v1/analytics", tags=["analytics"])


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
