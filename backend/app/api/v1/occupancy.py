from datetime import datetime, timedelta, timezone
from typing import Literal, Optional

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from app.config import settings
from app.db.repository import persist_driver_event, persist_occupancy_report
from app.db.store import store
from app.services.occupancy_engine import estimate_occupancy
from app.services.trust_engine import (
    REPORTER_WEIGHTS,
    hash_session_token,
    is_duplicate_submission,
)
from app.ws import ws_manager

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


class SpotOccupiedIn(BaseModel):
    parking_id: str
    session_token: str = Field(..., min_length=4)


class GateBlockAlertIn(BaseModel):
    parking_id: str
    bay_code: Optional[str] = None
    note: Optional[str] = None


class NavIntentIn(BaseModel):
    parking_id: str
    session_token: str = Field(..., min_length=4)


@router.post("/occupancy/report")
async def submit_occupancy_report(payload: OccupancyReportIn, request: Request):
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

    if payload.reporter_role in ("shopkeeper", "paid_attendant") and payload.reported_pct <= 60.0:
        loc["temporarily_blocked_until"] = None

    if getattr(request.app.state, "db_enabled", False):
        await persist_occupancy_report(
            parking_id=payload.parking_id,
            reported_pct=payload.reported_pct,
            reporter_role=payload.reporter_role,
            source_weight=weight,
            session_hash=sh,
            state=est.state,
            demo_mode=settings.DEMO_MODE,
        )

    zone_id = str(loc.get("zone") or "ZONE-SIT")
    await ws_manager.broadcast(
        zone_id,
        {
            "event": "occupancy_updated",
            "parking_id": payload.parking_id,
            "zone_id": zone_id,
            "state": est.state,
            "occupancy_pct": est.occupancy_pct,
        },
    )

    return {
        "parking_id": payload.parking_id,
        "occupancy_pct": est.occupancy_pct,
        "state": est.state,
        "confidence": est.confidence,
        "is_stale": est.is_stale,
    }


@router.post("/occupancy/events")
async def submit_driver_event(payload: DriverEventIn, request: Request):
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

    # Convert active check-ins into occupancy signal; expire them immediately on CHECK_OUT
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
    elif payload.event_type == "CHECK_OUT":
        for ev in store.entry_exit_events:
            if ev.get("parking_id") == payload.parking_id and ev.get("session_hash") == sh and ev.get("event_type") == "CHECK_IN":
                ev["expires_at_utc"] = now
        for rep in store.occupancy_reports:
            if rep.get("parking_id") == payload.parking_id and str(rep.get("session_hash", "")).startswith(f"{sh}:evt:"):
                rep["expires_at_utc"] = now

    if getattr(request.app.state, "db_enabled", False):
        await persist_driver_event(
            parking_id=payload.parking_id,
            event_type=payload.event_type,
            vehicle_type=payload.vehicle_type,
            session_hash=sh,
            expires_at_utc=expires_at,
            pass_issued_inr=payload.pass_issued_inr,
            demo_mode=settings.DEMO_MODE,
        )

    zone_id = str(loc.get("zone") or "ZONE-SIT")
    await ws_manager.broadcast(
        zone_id,
        {
            "event": "occupancy_updated",
            "parking_id": payload.parking_id,
            "zone_id": zone_id,
            "event_type": payload.event_type,
        },
    )

    return {
        "status": "recorded",
        "parking_id": payload.parking_id,
        "event_type": payload.event_type,
        "expires_at_utc": expires_at.isoformat() if expires_at else None,
        "nmc_slab_timer_minutes": settings.DRIVER_CHECKIN_TTL_MIN if payload.event_type == "CHECK_IN" else 0,
    }


@router.post("/occupancy/spot-still-occupied")
async def report_spot_still_occupied(payload: SpotOccupiedIn):
    """Driver 1-tap recovery when a listed spot is still physically occupied."""
    loc = store.locations.get(payload.parking_id)
    if not loc:
        raise HTTPException(status_code=404, detail="Parking location not found")

    now = datetime.now(timezone.utc)
    sh = hash_session_token(payload.session_token, settings.SESSION_HASH_SALT)
    store.occupancy_reports.append(
        {
            "parking_id": payload.parking_id,
            "reported_pct": 95.0,
            "reporter_role": "verified_surveyor",
            "reporter_weight": 0.9,
            "session_hash": f"{sh}:occ:{int(now.timestamp())}",
            "created_at": now,
            "expires_at_utc": now + timedelta(minutes=30),
        }
    )
    loc["availability_score"] = 0.05
    zone_id = str(loc.get("zone") or "ZONE-SIT")
    await ws_manager.broadcast(
        zone_id,
        {
            "event": "occupancy_updated",
            "parking_id": payload.parking_id,
            "zone_id": zone_id,
            "state": "FULL",
            "occupancy_pct": 95.0,
        },
    )
    return {"status": "locked_full", "parking_id": payload.parking_id, "state": "FULL", "occupancy_pct": 95.0}


@router.post("/occupancy/gate-block-alert")
async def trigger_gate_block_alert(payload: GateBlockAlertIn):
    """Zero-PII Scan.Alert.Move 5-min grace chime broadcast + overstay timer freeze."""
    loc = store.locations.get(payload.parking_id)
    if not loc:
        raise HTTPException(status_code=404, detail="Parking location not found")

    now = datetime.now(timezone.utc)
    bay_code = (payload.bay_code or payload.parking_id).strip()
    store.complaints.append(
        {
            "id": f"CMP-{len(store.complaints) + 1:04d}",
            "parking_id": payload.parking_id,
            "category": "Blocked_Encroached",
            "reporter_role": "driver",
            "session_hash": "zero-pii-gate-alert",
            "note": payload.note or f"Scan.Alert.Move 5-min Gate-Block Alert ({bay_code})",
            "status": "OPEN",
            "created_at": now,
        }
    )
    zone_id = str(loc.get("zone") or "ZONE-SIT")
    await ws_manager.broadcast(
        zone_id,
        {
            "event": "gate_block_alert",
            "parking_id": payload.parking_id,
            "zone_id": zone_id,
            "bay_code": bay_code,
            "grace_minutes": 5,
        },
    )
    return {
        "status": "alert_sent",
        "parking_id": payload.parking_id,
        "bay_code": bay_code,
        "grace_minutes": 5,
        "overstay_timer_frozen": True,
    }


@router.post("/occupancy/nav-intent")
async def record_passive_nav_intent(payload: NavIntentIn):
    """
    Zero-Driver-Report Twist Handler:
    When a driver navigates to a lane, parks, locks, and leaves WITHOUT reporting anything,
    passive navigation intent (with 45-min expected stay decay) updates occupancy automatically.
    """
    loc = store.locations.get(payload.parking_id)
    if not loc:
        raise HTTPException(status_code=404, detail="Parking location not found")

    now = datetime.now(timezone.utc)
    sh = hash_session_token(payload.session_token, settings.SESSION_HASH_SALT)
    expires_at = now + timedelta(minutes=45)

    # Avoid duplicate nav-intent inflation from the same session within 15 min
    already = any(
        r.get("parking_id") == payload.parking_id
        and r.get("session_hash") == f"{sh}:nav"
        and (now - r["created_at"]).total_seconds() < 900
        for r in store.occupancy_reports
        if r.get("created_at") is not None
    )
    if not already:
        store.occupancy_reports.append(
            {
                "parking_id": payload.parking_id,
                "reported_pct": 68.0,
                "reporter_role": "passive_nav_intent",
                "reporter_weight": 0.55,
                "session_hash": f"{sh}:nav",
                "created_at": now,
                "expires_at_utc": expires_at,
            }
        )

    zone_id = str(loc.get("zone") or "ZONE-SIT")
    await ws_manager.broadcast(
        zone_id,
        {
            "event": "occupancy_updated",
            "parking_id": payload.parking_id,
            "zone_id": zone_id,
            "source": "passive_nav_intent",
        },
    )
    return {
        "status": "passive_intent_recorded",
        "parking_id": payload.parking_id,
        "expected_stay_ttl_min": 45,
        "driver_reporting_required": False,
    }


@router.get("/occupancy/watchman-summary")
def watchman_summary(parking_id: Optional[str] = None):
    events = [
        e for e in store.entry_exit_events
        if parking_id is None or e.get("parking_id") == parking_id
    ]
    pass_events = [
        e for e in events
        if e.get("event_type") == "CHECK_IN" and (e.get("pass_issued_inr") or 0) > 0
    ]
    check_ins = sum(1 for e in events if e.get("event_type") == "CHECK_IN")
    check_outs = sum(1 for e in events if e.get("event_type") == "CHECK_OUT")
    total_revenue = sum(int(e.get("pass_issued_inr") or 0) for e in pass_events)
    watchman_share = sum(round(int(e.get("pass_issued_inr") or 0) * 0.5) for e in pass_events)
    recent = [
        {
            "parking_id": e["parking_id"],
            "vehicle_type": e.get("vehicle_type", "2W"),
            "amount_inr": int(e.get("pass_issued_inr") or 0),
            "issued_at": e["created_at"].isoformat() if hasattr(e.get("created_at"), "isoformat") else str(e.get("created_at")),
        }
        for e in pass_events[-5:][::-1]
    ]
    return {
        "parking_id": parking_id or "ALL",
        "total_passes_issued": len(pass_events),
        "total_revenue_inr": total_revenue,
        "watchman_share_inr": watchman_share,
        "net_active_delta": max(0, check_ins - check_outs),
        "recent_passes": recent,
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
