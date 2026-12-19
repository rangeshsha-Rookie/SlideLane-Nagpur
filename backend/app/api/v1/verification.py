from datetime import datetime, timezone
from typing import Literal, Optional

from fastapi import APIRouter, Header, HTTPException, Request
from pydantic import BaseModel

from app.api.v1.auth import decode_token
from app.db.repository import persist_audit_event, persist_location_verification
from app.db.store import store
from data.seed_loader import assign_curb_profile

router = APIRouter(prefix="/api/v1/verification", tags=["verification"])


class AuditIn(BaseModel):
    new_status: Literal["Field_Verified", "Remote_Screened", "Rejected"]
    confirmed_usable_width_m: Optional[float] = None
    notes: Optional[str] = None


@router.post("/{parking_id}/audit")
async def audit_location(
    parking_id: str,
    payload: AuditIn,
    request: Request,
    authorization: Optional[str] = Header(default=None),
):
    claims = decode_token(authorization)
    if claims.get("role") not in ("verifier", "admin"):
        raise HTTPException(status_code=403, detail="Only verifier or admin can audit locations")

    loc = store.locations.get(parking_id)
    if not loc:
        raise HTTPException(status_code=404, detail="Parking location not found")

    if claims.get("zone") not in ("ALL", loc.get("zone")):
        raise HTTPException(status_code=403, detail="Cross-zone audit not permitted")

    loc["verification_status"] = payload.new_status
    if payload.confirmed_usable_width_m is not None:
        loc["road_width_estimate_m"] = payload.confirmed_usable_width_m
    store.audit_logs.append(
        {
            "id": f"AUD-{len(store.audit_logs) + 1:04d}",
            "action": f"AUDIT_{payload.new_status.upper()}",
            "parking_id": parking_id,
            "actor": claims.get("sub"),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
    )
    if getattr(request.app.state, "db_enabled", False):
        await persist_location_verification(
            parking_id,
            payload.new_status,
            payload.confirmed_usable_width_m,
        )
        await persist_audit_event(
            "parking_locations",
            parking_id,
            f"AUDIT_{payload.new_status.upper()}",
            claims.get("sub") or "unknown",
        )
    return {
        "parking_id": parking_id,
        "verification_status": loc["verification_status"],
        "audited_by": claims.get("sub"),
    }


class NewParkingIn(BaseModel):
    parking_name: str
    zone: str
    entrance_latitude: float
    entrance_longitude: float
    road_width_estimate_m: float = 6.5
    allowed_vehicle_types: list[str] = ["2W", "4W"]
    curb_use_mode: Literal["PARKING", "EXPRESS_15M", "PUDO_DROP_OFF", "LOADING_BAY", "FLEX_ZONE"] = "FLEX_ZONE"
    max_vehicle_footprint: Literal["2W_Only", "Compact_4W_Hatchback", "All_4W_Incl_SUV"] = "Compact_4W_Hatchback"


@router.post("/parking")
async def add_surveyed_lane(
    payload: NewParkingIn,
    request: Request,
    authorization: Optional[str] = Header(default=None),
):
    claims = decode_token(authorization)
    if claims.get("role") not in ("verifier", "admin"):
        raise HTTPException(status_code=403, detail="Only verifier or admin can add lanes")
    if not (21.05 <= payload.entrance_latitude <= 21.25 and 79.00 <= payload.entrance_longitude <= 79.18):
        raise HTTPException(status_code=422, detail="Coordinates outside Nagpur bounds")

    pid = f"SL-NEW-{len(store.locations) + 1:03d}"
    allowed_vehicles = (
        ["2W"]
        if payload.max_vehicle_footprint == "2W_Only"
        else list(payload.allowed_vehicle_types or ["2W", "4W"])
    )
    curb_mode, operating_rules = assign_curb_profile(
        len(store.locations),
        "On_Street_Side_Lane",
        payload.road_width_estimate_m,
        allowed_vehicles,
        preferred_mode=payload.curb_use_mode,
    )
    loc_data = {
        "parking_id": pid,
        "parking_name": payload.parking_name,
        "zone": payload.zone,
        "parking_type": "On_Street_Side_Lane",
        "verification_status": "Remote_Screened",
        "legal_status": "Source_Supported_Legal",
        "allowed_vehicle_types": allowed_vehicles,
        "total_physical_capacity": 16,
        "entrance_latitude": payload.entrance_latitude,
        "entrance_longitude": payload.entrance_longitude,
        "road_width_estimate_m": payload.road_width_estimate_m,
        "curb_use_mode": curb_mode,
        "operating_hours_rules": operating_rules,
        "max_vehicle_footprint": payload.max_vehicle_footprint,
        "suitability_score": 82,
        "availability_score": 0.82,
        "temporarily_blocked_until": None,
        "placeholder_flag": False,
        "data_classification": "Remote_Screened",
    }
    store.locations[pid] = loc_data
    store.audit_logs.append(
        {
            "id": f"AUD-{len(store.audit_logs) + 1:04d}",
            "action": "LANE_ADDED",
            "parking_id": pid,
            "actor": claims.get("sub"),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
    )
    if getattr(request.app.state, "db_enabled", False):
        from app.db.repository import persist_audit_event, persist_new_parking_location

        await persist_new_parking_location(loc_data)
        await persist_audit_event(
            table_name="parking_locations",
            record_pk=pid,
            action="LANE_ADDED",
            actor=claims.get("sub") or "system",
        )
    return {"parking_id": pid, "verification_status": "Remote_Screened"}


@router.get("/audit-logs")
def list_audit_logs():
    return {"total": len(store.audit_logs), "logs": store.audit_logs[-50:][::-1]}
