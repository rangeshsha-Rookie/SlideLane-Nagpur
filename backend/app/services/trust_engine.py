import hashlib
from datetime import datetime, timedelta, timezone
from typing import Optional

REPORTER_WEIGHTS = {
    "paid_attendant": 0.95,
    "shopkeeper": 0.85,
    "verified_surveyor": 0.90,
    "driver": 0.65,
}

QUARANTINE_CATEGORIES = {"Blocked_Encroached", "Unsafe_Dark"}


def hash_session_token(raw_token: str, salt: str) -> str:
    """Zero-PII SHA-256 hash for driver session deduplication."""
    return hashlib.sha256(f"{salt}:{raw_token}".encode("utf-8")).hexdigest()


def is_duplicate_submission(
    existing_reports: list[dict],
    session_hash: str,
    parking_id: str,
    now: Optional[datetime] = None,
    dedup_window_min: int = 15,
) -> bool:
    """Reject duplicate (session_hash, parking_id) reports within 15 minutes."""
    now = now or datetime.now(timezone.utc)
    cutoff = now - timedelta(minutes=dedup_window_min)
    for rep in existing_reports:
        if (
            rep.get("session_hash") == session_hash
            and rep.get("parking_id") == parking_id
            and rep["created_at"] >= cutoff
        ):
            return True
    return False


def evaluate_circuit_breaker(
    complaints: list[dict],
    parking_id: str,
    now: Optional[datetime] = None,
    window_min: int = 30,
    quarantine_min: int = 120,
) -> Optional[datetime]:
    """Return temporarily_blocked_until if >=2 independent reports or 1 verifier flag in 30m."""
    now = now or datetime.now(timezone.utc)
    cutoff = now - timedelta(minutes=window_min)

    independent_sessions = set()
    for c in complaints:
        if c.get("parking_id") != parking_id:
            continue
        if c.get("category") not in QUARANTINE_CATEGORIES:
            continue
        if c["created_at"] < cutoff:
            continue
        if c.get("reporter_role") in ("shopkeeper", "verified_surveyor"):
            return now + timedelta(minutes=quarantine_min)
        independent_sessions.add(c.get("session_hash", c.get("id")))

    if len(independent_sessions) >= 2:
        return now + timedelta(minutes=quarantine_min)
    return None
