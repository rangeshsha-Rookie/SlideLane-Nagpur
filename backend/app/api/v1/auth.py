import base64
import hashlib
import hmac
import json
import time
from typing import Literal, Optional

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from app.config import settings

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])

DEMO_USERS = {
    "verifier@sidelane.nagpur": {"role": "verifier", "zone": "Sitabuldi"},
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
