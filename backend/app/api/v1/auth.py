import base64
import hashlib
import hmac
import json
import re
import secrets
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


def _hash_pin(pin: str) -> str:
    return hashlib.sha256(f"{settings.SESSION_HASH_SALT}:{pin.strip()}".encode()).hexdigest()


def _generate_temp_pin() -> str:
    return f"SL-{secrets.randbelow(9000) + 1000}"


def _normalize_contact(raw: str) -> str:
    cleaned = raw.strip().lower()
    digits = re.sub(r"\D", "", cleaned)
    if "@" not in cleaned and len(digits) >= 10:
        return digits[-10:]
    return cleaned


@router.post("/login")
def login(payload: LoginIn):
    ident = payload.email.strip()
    user = DEMO_USERS.get(ident.lower())
    if user:
        if len(payload.password) < 4:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        exp = int(time.time()) + settings.JWT_EXPIRE_MINUTES * 60
        token = _sign_token({"sub": ident.lower(), "role": user["role"], "zone": user["zone"], "exp": exp})
        return {"access_token": token, "token_type": "bearer", "role": user["role"], "zone": user["zone"]}

    norm_ident = _normalize_contact(ident)
    candidate_hash = _hash_pin(payload.password)
    for staff in reversed(store.staff_users):
        stored_hash = staff.get("password_hash")
        if not stored_hash:
            continue
        staff_contact = _normalize_contact(str(staff.get("contact", "")))
        staff_email = str(staff.get("email", "")).strip().lower()
        if (staff_contact and staff_contact == norm_ident) or (staff_email and staff_email == ident.lower()):
            if hmac.compare_digest(candidate_hash, stored_hash):
                exp = int(time.time()) + settings.JWT_EXPIRE_MINUTES * 60
                sub = str(staff.get("contact") or ident.lower())
                token = _sign_token({"sub": sub, "role": staff["role"], "zone": staff["zone"], "exp": exp})
                return {"access_token": token, "token_type": "bearer", "role": staff["role"], "zone": staff["zone"]}

    raise HTTPException(status_code=401, detail="Invalid credentials")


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
    return {
        "users": [{k: v for k, v in u.items() if k != "password_hash"} for u in store.staff_users]
    }


class PartnerSignupIn(BaseModel):
    full_name: str
    contact: str
    role: Literal["shopkeeper", "watchman"]
    zone: str
    lane_or_compound_name: str
    consent_note: Optional[str] = None


@router.post("/partner-signup")
async def partner_signup(payload: PartnerSignupIn, request: Request):
    if len(payload.full_name.strip()) < 2 or len(payload.contact.strip()) < 5:
        raise HTTPException(status_code=422, detail="Valid name and phone/email required")
    existing_nums = len(store.partner_requests) + 1
    req_id = f"REQ-{existing_nums:03d}"
    entry = {
        "request_id": req_id,
        "user_id": req_id,
        "full_name": payload.full_name.strip(),
        "contact": payload.contact.strip(),
        "role": payload.role,
        "zone": payload.zone,
        "lane_or_compound_name": payload.lane_or_compound_name.strip(),
        "status": "Pending_Field_Audit",
        "consent_note": (payload.consent_note or "").strip(),
        "reviewed_by": None,
        "created_at": str(int(time.time())),
    }
    store.partner_requests.insert(0, entry)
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
    if getattr(request.app.state, "db_enabled", False):
        from app.db.repository import persist_audit_event, persist_partner_request

        await persist_partner_request(entry)
        await persist_audit_event(
            table_name="partner_onboarding_requests",
            record_pk=req_id,
            action=f"PARTNER_SIGNUP_{payload.role.upper()}_PENDING",
            actor=payload.contact.strip(),
        )
    return {
        "request_id": req_id,
        "status": "Pending_Field_Audit",
        "message": "Onboarding request logged. An authorized NMC Auditor will verify your lane/compound before going live.",
    }


@router.get("/partner-requests")
def list_partner_requests(authorization: Optional[str] = Header(default=None)):
    claims = decode_token(authorization)
    if claims.get("role") not in ("admin", "verifier"):
        raise HTTPException(status_code=403, detail="Only verifier or admin can inspect partner requests")
    return {"count": len(store.partner_requests), "requests": store.partner_requests}


class PartnerDecisionIn(BaseModel):
    decision: Literal["Approved", "Rejected"]


@router.post("/partner-requests/{request_id}/decision")
async def decide_partner_request(
    request_id: str,
    payload: PartnerDecisionIn,
    request: Request,
    authorization: Optional[str] = Header(default=None),
):
    claims = decode_token(authorization)
    if claims.get("role") not in ("admin", "verifier"):
        raise HTTPException(status_code=403, detail="Only verifier or admin can approve/reject partner requests")
    target = next((r for r in store.partner_requests if r.get("request_id") == request_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Partner request not found")

    target["status"] = payload.decision
    target["reviewed_by"] = claims.get("sub")
    temp_pin: Optional[str] = None
    if payload.decision == "Approved":
        temp_pin = _generate_temp_pin()
        staff_entry = {
            "user_id": f"USR-{len(store.staff_users) + 1:03d}",
            "full_name": target["full_name"],
            "contact": target["contact"],
            "role": target["role"],
            "zone": target["zone"],
            "password_hash": _hash_pin(temp_pin),
            "created_by": claims.get("sub"),
        }
        store.staff_users.append(staff_entry)
    store.audit_logs.append(
        {
            "id": f"AUD-{len(store.audit_logs) + 1:04d}",
            "action": f"PARTNER_REQUEST_{payload.decision.upper()}",
            "parking_id": request_id,
            "actor": claims.get("sub"),
            "created_at": str(int(time.time())),
        }
    )
    if getattr(request.app.state, "db_enabled", False):
        from app.db.repository import persist_audit_event, persist_partner_request, persist_staff_user

        await persist_partner_request(target)
        if payload.decision == "Approved":
            await persist_staff_user(staff_entry)
        await persist_audit_event(
            table_name="partner_onboarding_requests",
            record_pk=request_id,
            action=f"PARTNER_REQUEST_{payload.decision.upper()}",
            actor=claims.get("sub") or "system",
        )
    resp = {"request_id": request_id, "status": payload.decision, "reviewed_by": claims.get("sub")}
    if temp_pin is not None:
        resp["login_id"] = target["contact"]
        resp["temp_pin"] = temp_pin
    return resp
