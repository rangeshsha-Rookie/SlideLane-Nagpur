import time
from typing import Literal, Optional

from fastapi import APIRouter, Header, HTTPException, Request
from pydantic import BaseModel, Field

from app.api.v1.auth import decode_token
from app.db.store import store

router = APIRouter(prefix="/api/v1/feedback", tags=["feedback"])


class FeedbackIn(BaseModel):
    category: Literal["Suggest New Lane", "App Bug / UX", "Wrong Rate / Sign"] = "Suggest New Lane"
    location: str = Field(default="", max_length=200)
    message: str = Field(..., min_length=2, max_length=1500)
    contact: Optional[str] = Field(default=None, max_length=120)


@router.post("")
async def submit_feedback(payload: FeedbackIn, request: Request):
    fid = f"FB-{len(store.feedback_items) + 1:04d}"
    item = {
        "feedback_id": fid,
        "category": payload.category,
        "location": payload.location.strip(),
        "message": payload.message.strip(),
        "contact": (payload.contact or "").strip(),
        "status": "OPEN",
        "created_at": str(int(time.time())),
    }
    store.feedback_items.insert(0, item)
    if getattr(request.app.state, "db_enabled", False):
        from app.db.repository import persist_app_feedback, persist_audit_event

        await persist_app_feedback(item)
        await persist_audit_event(
            table_name="app_feedback",
            record_pk=fid,
            action="FEEDBACK_SUBMITTED",
            actor=item["contact"] or "driver",
        )
    return {"feedback_id": fid, "status": "OPEN", "message": "Feedback saved for SideLane pilot team."}


@router.get("")
def list_feedback(authorization: Optional[str] = Header(default=None)):
    claims = decode_token(authorization)
    if claims.get("role") not in ("admin", "verifier"):
        raise HTTPException(status_code=403, detail="Only admin or verifier can view feedback inbox")
    return {"count": len(store.feedback_items), "items": store.feedback_items}
