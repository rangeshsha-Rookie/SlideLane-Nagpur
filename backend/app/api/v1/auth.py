import base64
import hashlib
import hmac
import json
import time
from typing import Literal, Optional

from fastapi import APIRouter, Header, HTTPException, Request
from pydantic import BaseModel

from app.config import settings
from app.db.store import store

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])

DEMO_USERS = {
    "verifier@sidelane.nagpur": {"role": "verifier", "zone": "Sitabuldi"},
    "shopkeeper@sidelane.nagpur": {"role": "shopkeeper", "zone": "Sitabuldi"},
    "watchman@sidelane.nagpur": {"role": "watchman", "zone": "Dharampeth"},
    "admin@sidelane.nagpur": {"role": "admin", "zone": "ALL"},
    "nmc@nagpur.gov.in": {"role": "nmc_viewer", "zone": "ALL"},
}


class LoginIn(BaseModel):
    email: str
    password: str


def _sign_token(payload: dict) -> str:
    body = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip("=")
    sig = hmac.new(
        settings.JWT_SIGNING_KEY.encode(), body.encode(), hashlib.sha256
    ).hexdigest()
    return f"{body}.{sig}"


def decode_token(authorization: Optional[str]) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Bearer token")
    token = authorization.split(" ", 1)[1].strip()
    if "." not in token:
        raise HTTPException(status_code=401, detail="Invalid token format")
    body, sig = token.rsplit(".", 1)
    expected = hmac.new(
        settings.JWT_SIGNING_KEY.encode(), body.encode(), hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(sig, expected):
        raise HTTPException(status_code=401, detail="Invalid token signature")
    pad = "=" * (-len(body) % 4)
    data = json.loads(base64.urlsafe_b64decode(body + pad).decode())
    if data.get("exp", 0) < time.time():
        raise HTTPException(status_code=401, detail="Token expired")
    return data


@router.post("/login")
def login(payload: LoginIn):
    user = DEMO_USERS.get(payload.email.lower())
    if not user or len(payload.password) < 4:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    exp = int(time.time()) + settings.JWT_EXPIRE_MINUTES * 60
    token = _sign_token({"sub": payload.email.lower(), "role": user["role"], "zone": user["zone"], "exp": exp})
    return {"access_token": token, "token_type": "bearer", "role": user["role"], "zone": user["zone"]}


@router.get("/me")
def me(authorization: Optional[str] = Header(default=None)):
    return decode_token(authorization)


class StaffUserIn(BaseModel):
    full_name: str
    role: Literal["shopkeeper", "watchman", "verifier", "admin"]
    zone: str


@router.post("/users")
async def create_staff_user(
    payload: StaffUserIn,
    request: Request,
    authorization: Optional[str] = Header(default=None),
):
    claims = decode_token(authorization)
    if claims.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Only admin can provision staff accounts")
    user = {
        "user_id": f"USR-{len(store.staff_users) + 1:03d}",
        "full_name": payload.full_name.strip(),
        "role": payload.role,
        "zone": payload.zone,
        "created_by": claims.get("sub"),
    }
    store.staff_users.append(user)
    store.audit_logs.append(
        {
            "id": f"AUD-{len(store.audit_logs) + 1:04d}",
            "action": f"USER_CREATED_{payload.role.upper()}",
            "parking_id": payload.zone,
            "actor": claims.get("sub"),
            "created_at": str(int(time.time())),
        }
    )
    if getattr(request.app.state, "db_enabled", False):
        from app.db.repository import persist_audit_event, persist_staff_user

        await persist_staff_user(user)
        await persist_audit_event(
            table_name="user_accounts",
            record_pk=user["user_id"],
            action=f"USER_CREATED_{payload.role.upper()}",
            actor=claims.get("sub") or "system",
        )
    return user


@router.get("/users")
def list_staff_users():
    return {"users": store.staff_users}


class PartnerSignupIn(BaseModel):
    full_name: str
    contact: str
    role: Literal["shopkeeper", "watchman"]
    zone: str
    lane_or_compound_name: str
    consent_note: Optional[str] = None


@router.post("/partner-signup")
def partner_signup(payload: PartnerSignupIn):
    if len(payload.full_name.strip()) < 2 or len(payload.contact.strip()) < 5:
        raise HTTPException(status_code=422, detail="Valid name and phone/email required")
    req_id = f"REQ-{len(store.staff_users) + 1:03d}"
    entry = {
        "user_id": req_id,
        "full_name": payload.full_name.strip(),
        "contact": payload.contact.strip(),
        "role": payload.role,
        "zone": payload.zone,
        "lane_or_compound_name": payload.lane_or_compound_name.strip(),
        "status": "Pending_Field_Audit",
        "consent_note": (payload.consent_note or "").strip(),
    }
    store.staff_users.append(entry)
    store.audit_logs.append(
        {
            "id": f"AUD-{len(store.audit_logs) + 1:04d}",
            "action": f"PARTNER_SIGNUP_{payload.role.upper()}_PENDING",
            "parking_id": payload.zone,
            "actor": payload.contact.strip(),
            "created_at": str(int(time.time())),
        }
    )
    return {
        "request_id": req_id,
        "status": "Pending_Field_Audit",
        "message": "Onboarding request logged. An authorized NMC Auditor will verify your lane/compound before going live.",
    }
