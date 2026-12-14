from datetime import datetime, timedelta, timezone
from typing import Literal, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.config import settings
from app.db.store import store
from app.services.occupancy_engine import estimate_occupancy
from app.services.trust_engine import (
    REPORTER_WEIGHTS,
    hash_session_token,
    is_duplicate_submission,
)

router = APIRouter(prefix="/api/v1", tags=["occupancy"])


class OccupancyReportIn(BaseModel):
    parking_id: str
    reported_pct: float = Field(..., ge=0.0, le=100.0)
    reporter_role: Literal["driver", "shopkeeper", "paid_attendant", "verified_surveyor"] = "driver"
    session_token: str = Field(..., min_length=4)


class DriverEventIn(BaseModel):
    parking_id: str
    event_type: Literal["CHECK_IN", "CHECK_OUT"]
    vehicle_type: Literal["2W", "4W"] = "2W"
    session_token: str = Field(..., min_length=4)
    pass_issued_inr: Optional[int] = None


@router.post("/occupancy/report")
def submit_occupancy_report(payload: OccupancyReportIn):
    loc = store.locations.get(payload.parking_id)
    if not loc:
        raise HTTPException(status_code=404, detail="Parking location not found")

    now = datetime.now(timezone.utc)
    sh = hash_session_token(payload.session_token, settings.SESSION_HASH_SALT)
    if is_duplicate_submission(store.occupancy_reports, sh, payload.parking_id, now=now):
        raise HTTPException(status_code=429, detail="Duplicate report within 15-minute window")

    weight = REPORTER_WEIGHTS.get(payload.reporter_role, 0.65)
    store.occupancy_reports.append(
        {
            "parking_id": payload.parking_id,
            "reported_pct": payload.reported_pct,
            "reporter_role": payload.reporter_role,
            "reporter_weight": weight,
            "session_hash": sh,
            "created_at": now,
            "expires_at_utc": None,
        }
    )

    relevant = [r for r in store.occupancy_reports if r["parking_id"] == payload.parking_id]
    est = estimate_occupancy(
        relevant,
        capacity=loc.get("total_physical_capacity"),
        now=now,
        half_life_min=settings.OCCUPANCY_HALF_LIFE_MIN,
        stale_cutoff_min=settings.OCCUPANCY_STALE_CUTOFF_MIN,
    )
    if est.occupancy_pct is not None:
        loc["availability_score"] = round(max(0.0, 1.0 - (est.occupancy_pct / 100.0)), 3)

    return {
        "parking_id": payload.parking_id,
        "occupancy_pct": est.occupancy_pct,
        "state": est.state,
        "confidence": est.confidence,
        "is_stale": est.is_stale,
    }


@router.post("/occupancy/events")
def submit_driver_event(payload: DriverEventIn):
    loc = store.locations.get(payload.parking_id)
    if not loc:
        raise HTTPException(status_code=404, detail="Parking location not found")

    now = datetime.now(timezone.utc)
    sh = hash_session_token(payload.session_token, settings.SESSION_HASH_SALT)
    expires_at = (
        now + timedelta(minutes=settings.DRIVER_CHECKIN_TTL_MIN)
        if payload.event_type == "CHECK_IN"
        else None
    )

    event = {
        "parking_id": payload.parking_id,
        "event_type": payload.event_type,
        "vehicle_type": payload.vehicle_type,
        "session_hash": sh,
        "pass_issued_inr": payload.pass_issued_inr,
        "created_at": now,
        "expires_at_utc": expires_at,
    }
    store.entry_exit_events.append(event)

    # Convert active check-ins into occupancy signal
    if payload.event_type == "CHECK_IN":
        store.occupancy_reports.append(
            {
                "parking_id": payload.parking_id,
                "reported_pct": 70.0,
                "reporter_role": "driver",
                "reporter_weight": REPORTER_WEIGHTS["driver"],
                "session_hash": f"{sh}:evt:{int(now.timestamp())}",
                "created_at": now,
                "expires_at_utc": expires_at,
            }
        )

    return {
        "status": "recorded",
        "parking_id": payload.parking_id,
        "event_type": payload.event_type,
        "expires_at_utc": expires_at.isoformat() if expires_at else None,
        "nmc_slab_timer_minutes": settings.DRIVER_CHECKIN_TTL_MIN if payload.event_type == "CHECK_IN" else 0,
    }


@router.get("/parking/{parking_id}")
def get_parking_detail(parking_id: str):
    loc = store.locations.get(parking_id)
    if not loc:
        raise HTTPException(status_code=404, detail="Parking location not found")
    now = datetime.now(timezone.utc)
    relevant = [r for r in store.occupancy_reports if r["parking_id"] == parking_id]
    est = estimate_occupancy(
        relevant,
        capacity=loc.get("total_physical_capacity"),
        now=now,
        half_life_min=settings.OCCUPANCY_HALF_LIFE_MIN,
        stale_cutoff_min=settings.OCCUPANCY_STALE_CUTOFF_MIN,
    )
    return {
        **loc,
        "live_occupancy": {
            "occupancy_pct": est.occupancy_pct,
            "state": est.state,
            "confidence": est.confidence,
            "is_stale": est.is_stale,
        },
    }
