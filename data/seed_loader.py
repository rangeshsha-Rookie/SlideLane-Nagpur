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


def assign_curb_profile(
    idx: int,
    parking_type: str,
    width_m: float,
    allowed_vehicles: list[str],
    preferred_mode: str | None = None,
) -> tuple[str, list[dict[str, Any]]]:
    """Assign NACTO/OMF-CDS inspired time-of-day curb schedules for a parking bay."""
    day_allowed = list(allowed_vehicles)
    is_2w_only = not any("4W" in v for v in day_allowed)

    if preferred_mode:
        mode = preferred_mode
    elif parking_type in ("Off-Street", "Multi-Level", "Owner_Authorized_Micro_Lot"):
        mode = "PARKING"
    elif idx % 4 == 1:
        mode = "EXPRESS_15M"
    elif not is_2w_only and width_m < 7.5 and idx % 3 == 0:
        mode = "FLEX_ZONE"
    elif idx % 5 == 2:
        mode = "PUDO_DROP_OFF"
    else:
        mode = "PARKING"

    if mode == "FLEX_ZONE":
        rules = [
            {
                "start_min": 420,
                "end_min": 630,
                "mode": "LOADING_BAY",
                "allowed": ["2W", "4W", "LOADING"],
                "label": "07:00–10:30 AM: Shop & Zepto/Blinkit Loading Bay",
            },
            {
                "start_min": 630,
                "end_min": 1050,
                "mode": "PARKING",
                "allowed": day_allowed,
                "label": "10:30 AM–05:30 PM: Public 2W + Compact 4W",
            },
            {
                "start_min": 1050,
                "end_min": 1350,
                "mode": "PUDO_DROP_OFF",
                "allowed": ["2W"],
                "label": "05:30–10:30 PM: Peak 2W-Only + 5m PUDO",
            },
            {
                "start_min": 1350,
                "end_min": 420,
                "mode": "PARKING",
                "allowed": day_allowed,
                "label": "10:30 PM–07:00 AM: Night Open Parking",
            },
        ]
    elif mode == "LOADING_BAY":
        rules = [
            {
                "start_min": 420,
                "end_min": 690,
                "mode": "LOADING_BAY",
                "allowed": ["2W", "4W", "LOADING"],
                "label": "07:00–11:30 AM: Delivery / Zepto Loading Zone",
            },
            {
                "start_min": 690,
                "end_min": 1350,
                "mode": "PARKING",
                "allowed": day_allowed,
                "label": "11:30 AM–10:30 PM: Public Short-Stay Parking",
            },
            {
                "start_min": 1350,
                "end_min": 420,
                "mode": "PARKING",
                "allowed": day_allowed,
                "label": "10:30 PM–07:00 AM: Night Open Parking",
            },
        ]
    elif mode == "EXPRESS_15M":
        rules = [
            {
                "start_min": 420,
                "end_min": 630,
                "mode": "LOADING_BAY",
                "allowed": ["2W", "4W", "LOADING"],
                "label": "07:00–10:30 AM: Quick Delivery / Loading",
            },
            {
                "start_min": 630,
                "end_min": 1350,
                "mode": "EXPRESS_15M",
                "allowed": day_allowed,
                "label": "10:30 AM–10:30 PM: 15m Express Quick-Stop",
            },
            {
                "start_min": 1350,
                "end_min": 420,
                "mode": "PARKING",
                "allowed": day_allowed,
                "label": "10:30 PM–07:00 AM: Night Open Parking",
            },
        ]
    elif mode == "PUDO_DROP_OFF":
        rules = [
            {
                "start_min": 420,
                "end_min": 630,
                "mode": "LOADING_BAY",
                "allowed": ["2W", "4W", "LOADING"],
                "label": "07:00–10:30 AM: Shop Unloading + Drop-Off",
            },
            {
                "start_min": 630,
                "end_min": 1350,
                "mode": "PUDO_DROP_OFF",
                "allowed": day_allowed,
                "label": "10:30 AM–10:30 PM: 5m PUDO Lane Mouth",
            },
            {
                "start_min": 1350,
                "end_min": 420,
                "mode": "PARKING",
                "allowed": day_allowed,
                "label": "10:30 PM–07:00 AM: Night Open Parking",
            },
        ]
    else:
        rules = [
            {
                "start_min": 420,
                "end_min": 1050,
                "mode": "PARKING",
                "allowed": day_allowed,
                "label": "07:00 AM–05:30 PM: All-Day Legal Side-Lane",
            },
            {
                "start_min": 1050,
                "end_min": 1350,
                "mode": "PARKING",
                "allowed": day_allowed,
                "label": "05:30–10:30 PM: Evening Lit Public Parking",
            },
            {
                "start_min": 1350,
                "end_min": 420,
                "mode": "PARKING",
                "allowed": day_allowed,
                "label": "10:30 PM–07:00 AM: Night Open Parking",
            },
        ]
    return mode, rules


def load_parking_locations(demo_mode: bool = True) -> list[dict[str, Any]]:
    """Idempotent seed loader skipping placeholder rows and keeping Remote_Screened separate."""
    locations: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    # 1. Load visually triaged approved side-lane candidates (60 sorted lanes)
    staging_path = SEEDS_DIR / "SideLane_Nagpur_Top80_Remote_Screened_Staging.csv"
    if staging_path.exists():
        with staging_path.open(encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                pid = r["candidate_id"]
                if pid in seen_ids:
                    continue
                triage = (r.get("triage_decision") or "").strip()
                if triage in ("Rejected_No_Parking", "Pending_Review"):
                    continue
                seen_ids.add(pid)
                mode = r.get("recommended_vehicle_mode", "2W_And_Compact_4W")
                is_2w_only = mode == "2W_Only" or triage == "Approved_2W_Only"
                allowed = ["2W"] if is_2w_only else ["2W", "4W"]
                score = int(r.get("suitability_score") or 75)
                width_m = float(r.get("road_width_estimate_m") or 7.0)
                curb_mode, operating_rules = assign_curb_profile(
                    len(locations), "On_Street_Side_Lane", width_m, allowed
                )
                locations.append(
                    {
                        "parking_id": pid,
                        "parking_name": r["road_name"],
                        "zone": r["zone"],
                        "parking_type": "On_Street_Side_Lane",
                        "verification_status": r.get("verification_status", "Remote_Screened"),
                        "legal_status": "Source_Supported_Legal",
                        "allowed_vehicle_types": allowed,
                        "total_physical_capacity": 12 if is_2w_only else 20,
                        "entrance_latitude": float(r["entrance_latitude"]),
                        "entrance_longitude": float(r["entrance_longitude"]),
                        "centroid_latitude": float(r["centroid_latitude"]),
                        "centroid_longitude": float(r["centroid_longitude"]),
                        "road_width_estimate_m": width_m,
                        "lighting_proxy": r.get("lighting_proxy", "Needs_Night_Check"),
                        "nearby_pois": r.get("nearby_pois", ""),
                        "local_streetview_front": r.get("local_streetview_front", ""),
                        "local_streetview_side": r.get("local_streetview_side", ""),
                        "curb_use_mode": curb_mode,
                        "operating_hours_rules": operating_rules,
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
                allowed_master = [v.strip() for v in r.get("allowed_vehicle_types", "2W,4W").split(",") if v.strip()]
                curb_mode, operating_rules = assign_curb_profile(
                    len(locations), r["parking_type"], 7.0, allowed_master
                )
                locations.append(
                    {
                        "parking_id": pid,
                        "parking_name": r["parking_name"],
                        "zone": r["zone_id"],
                        "parking_type": r["parking_type"],
                        "verification_status": r["verification_status"],
                        "legal_status": r["legal_status"],
                        "allowed_vehicle_types": allowed_master,
                        "total_physical_capacity": cap,
                        "entrance_latitude": lat,
                        "entrance_longitude": lon,
                        "curb_use_mode": curb_mode,
                        "operating_hours_rules": operating_rules,
                        "suitability_score": 85,
                        "availability_score": 0.7,
                        "temporarily_blocked_until": None,
                        "placeholder_flag": False,
                        "data_classification": r.get("data_classification", "Verified Actual Data"),
                    }
                )

    # 3. Maha Metro Station Park & Ride overflow hubs (Airport South -> Automotive Square corridor)
    metro_nodes = [
        ("SL-METRO-01", "Sitabuldi Metro Interchange Park & Ride", "Sitabuldi", 21.1449, 79.0803, 120),
        ("SL-METRO-02", "Jhansi Rani Sq Metro Lot (Overflow)", "Sitabuldi", 21.1422, 79.0785, 80),
        ("SL-METRO-03", "Subhash Nagar Metro Park & Ride", "Dharampeth", 21.1329, 79.0485, 100),
        ("SL-METRO-04", "Kasturchand Park Metro Lot", "Sadar", 21.1536, 79.0819, 90),
        ("SL-METRO-05", "Airport South Metro Feeder Lot", "Sitabuldi", 21.0872, 79.0556, 110),
        ("SL-METRO-06", "Automotive Square Metro Park & Ride", "Sadar", 21.1825, 79.1045, 120),
    ]
    for mpid, mname, mzone, mlat, mlon, mcap in metro_nodes:
        if mpid in seen_ids:
            continue
        seen_ids.add(mpid)
        curb_mode, operating_rules = assign_curb_profile(len(locations), "Owner_Authorized_Micro_Lot", 10.0, ["2W", "4W"], "PARKING")
        locations.append(
            {
                "parking_id": mpid,
                "parking_name": mname,
                "zone": mzone,
                "parking_type": "Owner_Authorized_Micro_Lot",
                "verification_status": "Field_Verified",
                "legal_status": "NMC_Authorized",
                "allowed_vehicle_types": ["2W", "4W"],
                "total_physical_capacity": mcap,
                "entrance_latitude": mlat,
                "entrance_longitude": mlon,
                "road_width_estimate_m": 10.0,
                "lighting_proxy": "Street_Lit_Verified",
                "nearby_pois": "Maha Metro Station Park & Ride • Feeder Overflow",
                "curb_use_mode": curb_mode,
                "operating_hours_rules": operating_rules,
                "suitability_score": 88,
                "availability_score": 0.85,
                "temporarily_blocked_until": None,
                "placeholder_flag": False,
                "data_classification": "Verified Actual Data",
            }
        )

    return locations
