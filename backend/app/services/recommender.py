import math
from datetime import datetime, timedelta, timezone
from typing import Optional

from app.db.store import store
from app.services.occupancy_engine import estimate_occupancy

IST_TZ = timezone(timedelta(hours=5, minutes=30))

LEGAL_TRUST_SCORES = {
    "NMC_Authorized": 1.0,
    "Source_Supported_Legal": 0.85,
    "Owner_Authorized_Micro_Lot": 0.75,
}

EXCLUDED_VERIFICATION_STATUSES = {"Unverified_Candidate", "Remote_Screened"}


def _estimate_hourly_prior_pct(loc: dict, minute_of_day: int) -> tuple[float, str]:
    """Conservative historical occupancy prior by IST hour & zone (tagged Estimated Data)."""
    hour = (minute_of_day // 60) % 24
    zone = str(loc.get("zone") or "")
    is_sitabuldi = "Sitabuldi" in zone or "SIT" in zone
    if 7 <= hour < 11:
        return 38.0, "Typically Light (07–11 AM) • Estimated Data"
    if 11 <= hour < 17:
        return (62.0 if is_sitabuldi else 52.0), "Typically Moderate (11 AM–5 PM) • Estimated Data"
    if 17 <= hour < 22:
        return (78.0 if is_sitabuldi else 68.0), "Usually Filling at this hour • Estimated Data"
    return 18.0, "Typically Open (Night) • Estimated Data"


def _resolve_active_curb_window(loc: dict, minute_of_day: int) -> tuple[str, list[str], str]:
    """Evaluate active time-of-day Flex-Zone rule for IST minute_of_day (0..1439)."""
    rules = loc.get("operating_hours_rules") or []
    base_mode = str(loc.get("curb_use_mode") or "PARKING")
    base_allowed = list(loc.get("allowed_vehicle_types") or ["2W", "4W"])
    for rule in rules:
        s_min = int(rule.get("start_min", 0))
        e_min = int(rule.get("end_min", 1440))
        in_window = (
            s_min <= minute_of_day < e_min
            if s_min < e_min
            else (minute_of_day >= s_min or minute_of_day < e_min)
        )
        if in_window:
            return (
                str(rule.get("mode") or base_mode),
                list(rule.get("allowed") or base_allowed),
                str(rule.get("label") or ""),
            )
    return base_mode, base_allowed, ""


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
    hour_ist: Optional[float] = None,
    curb_mode: Optional[str] = None,
) -> list[dict]:
    """Side-Lane-First ranking per PRD v2.2 with dynamic IST Flex-Zone time-window filtering."""
    now = now or datetime.now(timezone.utc)
    if hour_ist is not None:
        minute_of_day = int(round((hour_ist % 24.0) * 60)) % 1440
    else:
        ist_now = now.astimezone(IST_TZ)
        minute_of_day = ist_now.hour * 60 + ist_now.minute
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
        active_curb_mode, active_allowed, active_window_label = _resolve_active_curb_window(loc, minute_of_day)
        if curb_mode and curb_mode != "ALL":
            if curb_mode == "LOADING_BAY":
                has_loading = active_curb_mode == "LOADING_BAY" or any(
                    r.get("mode") == "LOADING_BAY" for r in (loc.get("operating_hours_rules") or [])
                )
                if not has_loading:
                    continue
            else:
                if vehicle_type not in active_allowed:
                    continue
                if active_curb_mode != curb_mode and loc.get("curb_use_mode") != curb_mode:
                    continue
        elif vehicle_type not in active_allowed:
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
        width_m = float(loc.get("road_width_estimate_m") or 0.0)
        supports_4w = any("4W" in str(v) for v in allowed)
        if not supports_4w:
            vehicle_fit = "2W_ONLY"
        elif width_m >= 7.0 or loc.get("parking_type") in ("Off-Street", "Multi-Level"):
            vehicle_fit = "ALL_4W_SUV"
        else:
            vehicle_fit = "COMPACT_4W"

        # Highlight vehicle-appropriate bays so 2W vs 4W rankings clearly differ
        vehicle_bonus = 0.0
        if vehicle_type == "2W" and vehicle_fit == "2W_ONLY":
            vehicle_bonus = 0.08
        elif vehicle_type == "4W" and vehicle_fit == "ALL_4W_SUV":
            vehicle_bonus = 0.08

        final_score = round(
            0.35 * dist_score
            + 0.25 * avail_score
            + 0.25 * legal_score
            + 0.15 * tariff_score
            + side_lane_bonus
            + vehicle_bonus,
            4,
        )

        item = dict(loc)
        item["vehicle_fit"] = vehicle_fit
        item["curb_use_mode"] = loc.get("curb_use_mode") or "PARKING"
        item["active_curb_mode"] = active_curb_mode
        item["active_allowed_vehicles"] = active_allowed
        item["active_window_label"] = active_window_label
        item["operating_hours_rules"] = loc.get("operating_hours_rules") or []
        reports = [r for r in store.occupancy_reports if r.get("parking_id") == loc.get("parking_id")]
        active_events = [
            e
            for e in store.entry_exit_events
            if e.get("parking_id") == loc.get("parking_id")
            and e.get("event_type") == "CHECK_IN"
            and (e.get("expires_at_utc") is None or e["expires_at_utc"] > now)
        ]
        has_fresh_staff_override = any(
            float(r.get("reporter_weight", 0.0)) >= 0.85
            and (now - r["created_at"]).total_seconds() <= 900
            for r in reports
            if r.get("created_at") is not None
        )
        if active_events and loc.get("total_physical_capacity") and not has_fresh_staff_override:
            reports = list(reports) + [
                {
                    "occupied_count": len(active_events),
                    "created_at": now,
                    "source_weight": 0.7,
                }
            ]
        prior_pct, prior_label = _estimate_hourly_prior_pct(loc, minute_of_day)
        occ = estimate_occupancy(
            reports,
            loc.get("total_physical_capacity"),
            hourly_prior_pct=prior_pct,
            now=now,
        )
        item["occupancy_state"] = occ.state
        item["occupancy_pct"] = occ.occupancy_pct
        item["occupancy_confidence"] = occ.confidence
        item["occupancy_is_stale"] = occ.is_stale
        item["uses_hourly_prior"] = occ.uses_hourly_prior
        item["hourly_prior_pct"] = prior_pct if occ.uses_hourly_prior else None
        item["hourly_prior_label"] = prior_label if occ.uses_hourly_prior else ""
        item["walking_distance_m"] = round(walk_m, 1)
        item["walk_back_minutes"] = walk_min
        item["rank_score"] = final_score
        ranked.append(item)

    ranked.sort(key=lambda x: x["rank_score"], reverse=True)
    return ranked
