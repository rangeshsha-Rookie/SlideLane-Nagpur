import math
from datetime import datetime, timezone
from typing import Optional

from app.db.store import store
from app.services.occupancy_engine import estimate_occupancy

LEGAL_TRUST_SCORES = {
    "NMC_Authorized": 1.0,
    "Source_Supported_Legal": 0.85,
    "Owner_Authorized_Micro_Lot": 0.75,
}

EXCLUDED_VERIFICATION_STATUSES = {"Unverified_Candidate", "Remote_Screened"}


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def rank_parking_candidates(
    locations: list[dict],
    user_lat: float,
    user_lon: float,
    vehicle_type: str = "2W",
    max_walk_m: float = 400.0,
    now: Optional[datetime] = None,
    include_remote_screened_demo: bool = False,
) -> list[dict]:
    """Side-Lane-First ranking per PRD v2.2 (1.3x pedestrian detour, 72 m/min)."""
    now = now or datetime.now(timezone.utc)
    ranked = []

    for loc in locations:
        if loc.get("placeholder_flag"):
            continue
        vstatus = loc.get("verification_status", "")
        if vstatus in EXCLUDED_VERIFICATION_STATUSES and not include_remote_screened_demo:
            continue
        lstatus = loc.get("legal_status", "")
        if lstatus not in LEGAL_TRUST_SCORES:
            continue
        blocked_until = loc.get("temporarily_blocked_until")
        if blocked_until is not None and blocked_until > now:
            continue
        allowed = loc.get("allowed_vehicle_types", ["2W", "4W"])
        if vehicle_type not in allowed:
            continue

        elat = loc.get("entrance_latitude") or loc.get("latitude")
        elon = loc.get("entrance_longitude") or loc.get("longitude")
        if elat is None or elon is None:
            continue

        straight_m = haversine_m(user_lat, user_lon, float(elat), float(elon))
        walk_m = straight_m * 1.3
        if walk_m > max_walk_m:
            continue
        walk_min = round(walk_m / 72.0, 1)

        dist_score = max(0.0, 1.0 - (walk_m / max_walk_m))
        avail_score = float(loc.get("availability_score", 0.6))
        legal_score = LEGAL_TRUST_SCORES[lstatus]
        tariff_score = float(loc.get("tariff_score", 0.8))
        is_sidelane = loc.get("parking_type") in ("On_Street_Side_Lane", "Owner_Authorized_Micro_Lot")
        side_lane_bonus = 0.15 if is_sidelane else 0.0

        final_score = round(
            0.35 * dist_score
            + 0.25 * avail_score
            + 0.25 * legal_score
            + 0.15 * tariff_score
            + side_lane_bonus,
            4,
        )

        item = dict(loc)
        reports = [r for r in store.occupancy_reports if r.get("parking_id") == loc.get("parking_id")]
        active_events = [
            e
            for e in store.entry_exit_events
            if e.get("parking_id") == loc.get("parking_id")
            and e.get("event_type") == "CHECK_IN"
            and (e.get("expires_at_utc") is None or e["expires_at_utc"] > now)
        ]
        if active_events and loc.get("total_physical_capacity"):
            reports = list(reports) + [
                {
                    "occupied_count": len(active_events),
                    "created_at": now,
                    "source_weight": 0.7,
                }
            ]
        occ = estimate_occupancy(reports, loc.get("total_physical_capacity"), now=now)
        item["occupancy_state"] = occ.state
        item["occupancy_pct"] = occ.occupancy_pct
        item["occupancy_confidence"] = occ.confidence
        item["occupancy_is_stale"] = occ.is_stale
        item["walking_distance_m"] = round(walk_m, 1)
        item["walk_back_minutes"] = walk_min
        item["rank_score"] = final_score
        ranked.append(item)

    ranked.sort(key=lambda x: x["rank_score"], reverse=True)
    return ranked
