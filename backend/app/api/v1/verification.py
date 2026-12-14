from typing import Literal, Optional

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from app.api.v1.auth import decode_token
from app.db.store import store

router = APIRouter(prefix="/api/v1/verification", tags=["verification"])


class AuditIn(BaseModel):
    new_status: Literal["Field_Verified", "Remote_Screened", "Rejected"]
    confirmed_usable_width_m: Optional[float] = None
    notes: Optional[str] = None


@router.post("/{parking_id}/audit")
def audit_location(
    parking_id: str,
    payload: AuditIn,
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
    return {
        "parking_id": parking_id,
        "verification_status": loc["verification_status"],
        "audited_by": claims.get("sub"),
    }
