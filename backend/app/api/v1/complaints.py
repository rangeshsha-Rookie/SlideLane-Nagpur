from datetime import datetime, timezone
from typing import Literal, Optional

from fastapi import APIRouter, Header, HTTPException, Request
from pydantic import BaseModel, Field

from app.api.v1.auth import decode_token
from app.config import settings
from app.db.repository import persist_complaint
from app.db.store import store
from app.services.trust_engine import evaluate_circuit_breaker, hash_session_token
from app.ws import ws_manager

router = APIRouter(prefix="/api/v1", tags=["complaints"])


class ComplaintIn(BaseModel):
    parking_id: str
    category: Literal["Blocked_Encroached", "Unsafe_Dark", "Overcharging", "Signage_Conflict"]
    reporter_role: Literal["driver", "shopkeeper", "verified_surveyor"] = "driver"
    session_token: str = Field(..., min_length=4)
    note: Optional[str] = None


@router.post("/complaints")
async def create_complaint(payload: ComplaintIn, request: Request):
    loc = store.locations.get(payload.parking_id)
    if not loc:
        raise HTTPException(status_code=404, detail="Parking location not found")

    now = datetime.now(timezone.utc)
    sh = hash_session_token(payload.session_token, settings.SESSION_HASH_SALT)
    comp = {
        "id": f"CMP-{len(store.complaints) + 1:04d}",
        "parking_id": payload.parking_id,
        "category": payload.category,
        "reporter_role": payload.reporter_role,
        "session_hash": sh,
        "note": payload.note or "",
        "status": "OPEN",
        "created_at": now,
    }
    store.complaints.append(comp)

    blocked_until = evaluate_circuit_breaker(
        store.complaints,
        payload.parking_id,
        now=now,
        window_min=settings.CIRCUIT_BREAKER_WINDOW_MIN,
        quarantine_min=settings.CIRCUIT_BREAKER_QUARANTINE_MIN,
    )
    if blocked_until is not None:
        loc["temporarily_blocked_until"] = blocked_until

    if getattr(request.app.state, "db_enabled", False):
        await persist_complaint(
            parking_id=payload.parking_id,
            category=payload.category,
            reporter_role=payload.reporter_role,
            session_hash=sh,
            note=payload.note or "",
            blocked_until=blocked_until,
        )

    zone_id = str(loc.get("zone") or "ZONE-SIT")
    await ws_manager.broadcast(
        zone_id,
        {
            "event": "complaint_updated",
            "parking_id": payload.parking_id,
            "zone_id": zone_id,
            "quarantined": blocked_until is not None,
        },
    )

    return {
        "complaint_id": comp["id"],
        "parking_id": payload.parking_id,
        "quarantined": blocked_until is not None,
        "temporarily_blocked_until": blocked_until.isoformat() if blocked_until else None,
    }


@router.get("/complaints")
def list_complaints():
    now = datetime.now(timezone.utc)
    quarantined = [
        {
            "parking_id": pid,
            "parking_name": loc["parking_name"],
            "zone": loc["zone"],
            "temporarily_blocked_until": loc["temporarily_blocked_until"].isoformat(),
        }
        for pid, loc in store.locations.items()
        if loc.get("temporarily_blocked_until") and loc["temporarily_blocked_until"] > now
    ]
    return {
        "total_complaints": len(store.complaints),
        "quarantined_lanes": quarantined,
        "complaints": [
            {**c, "created_at": c["created_at"].isoformat()} for c in store.complaints
        ],
    }


class ComplaintPatchIn(BaseModel):
    status: Literal["OPEN", "UNDER_REVIEW", "RESOLVED", "DISMISSED"]
    clear_quarantine: bool = False
    resolution_note: Optional[str] = None


@router.patch("/complaints/{complaint_id}")
async def update_complaint(
    complaint_id: str,
    payload: ComplaintPatchIn,
    request: Request,
    authorization: Optional[str] = Header(default=None),
):
    claims = decode_token(authorization)
    if claims.get("role") not in ("admin", "verifier"):
        raise HTTPException(status_code=403, detail="Only admin or verifier can triage complaints")

    target = next((c for c in store.complaints if c["id"] == complaint_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Complaint not found")

    target["status"] = payload.status
    if payload.resolution_note:
        target["note"] = payload.resolution_note

    if payload.clear_quarantine:
        loc = store.locations.get(target["parking_id"])
        if loc:
            loc["temporarily_blocked_until"] = None

    store.audit_logs.append(
        {
            "id": f"AUD-{len(store.audit_logs) + 1:04d}",
            "action": f"COMPLAINT_{payload.status}",
            "parking_id": target["parking_id"],
            "actor": claims.get("sub"),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
    )
    if getattr(request.app.state, "db_enabled", False):
        from app.db.repository import persist_audit_event, persist_complaint_resolution

        await persist_complaint_resolution(
            complaint_id=complaint_id,
            status=payload.status,
            clear_quarantine=payload.clear_quarantine,
            parking_id=target["parking_id"],
            resolution_note=payload.resolution_note,
        )
        await persist_audit_event(
            table_name="complaints",
            record_pk=complaint_id,
            action=f"COMPLAINT_{payload.status}",
            actor=claims.get("sub") or "system",
        )
    loc = store.locations.get(target["parking_id"])
    zone_id = str((loc or {}).get("zone") or "ZONE-SIT")
    await ws_manager.broadcast(
        zone_id,
        {
            "event": "complaint_updated",
            "parking_id": target["parking_id"],
            "zone_id": zone_id,
            "quarantine_cleared": payload.clear_quarantine,
        },
    )

    return {
        "complaint_id": complaint_id,
        "status": target["status"],
        "quarantine_cleared": payload.clear_quarantine,
    }
