from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from app.main import app
from app.services.occupancy_engine import classify_occupancy_state, estimate_occupancy
from app.services.recommender import rank_parking_candidates
from app.services.trust_engine import evaluate_circuit_breaker, hash_session_token, is_duplicate_submission


def test_occupancy_decay_and_ttl():
    now = datetime(2026, 12, 15, 12, 0, tzinfo=timezone.utc)
    reports = [
        {"reported_pct": 80.0, "reporter_weight": 0.9, "created_at": now - timedelta(minutes=5)},
        {"reported_pct": 20.0, "reporter_weight": 0.9, "created_at": now - timedelta(minutes=10), "expires_at_utc": now - timedelta(minutes=1)},
    ]
    res = estimate_occupancy(reports, capacity=20, now=now)
    assert res.occupancy_pct == 80.0
    assert res.state == "FILLING"
    assert not res.is_stale


def test_occupancy_hysteresis():
    assert classify_occupancy_state(62.0, previous_state="AVAILABLE") == "AVAILABLE"
    assert classify_occupancy_state(62.0, previous_state=None) == "FILLING"


def test_trust_dedup_and_circuit_breaker():
    now = datetime(2026, 12, 15, 12, 0, tzinfo=timezone.utc)
    sh1 = hash_session_token("driver-a", "salt")
    sh2 = hash_session_token("driver-b", "salt")
    reports = [{"session_hash": sh1, "parking_id": "P1", "created_at": now - timedelta(minutes=5)}]
    assert is_duplicate_submission(reports, sh1, "P1", now=now) is True
    assert is_duplicate_submission(reports, sh2, "P1", now=now) is False

    complaints = [
        {"parking_id": "P1", "category": "Blocked_Encroached", "session_hash": sh1, "created_at": now - timedelta(minutes=10)},
        {"parking_id": "P1", "category": "Unsafe_Dark", "session_hash": sh2, "created_at": now - timedelta(minutes=2)},
    ]
    blocked = evaluate_circuit_breaker(complaints, "P1", now=now)
    assert blocked is not None and blocked > now


def test_recommender_filters_remote_screened_in_prod():
    locs = [
        {
            "parking_id": "CAND-1",
            "parking_type": "On_Street_Side_Lane",
            "verification_status": "Remote_Screened",
            "legal_status": "Source_Supported_Legal",
            "entrance_latitude": 21.1436,
            "entrance_longitude": 79.0835,
        }
    ]
    assert rank_parking_candidates(locs, 21.1436, 79.0835, include_remote_screened_demo=False) == []
    assert len(rank_parking_candidates(locs, 21.1436, 79.0835, include_remote_screened_demo=True)) == 1


def test_api_health_and_nearby():
    client = TestClient(app)
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

    rz = client.get("/api/v1/zones")
    assert rz.status_code == 200
    assert rz.json()["count"] >= 3

    rn = client.get("/api/v1/parking/nearby?lat=21.1436&lon=79.0835&vehicle=2W")
    assert rn.status_code == 200
    assert rn.json()["count"] >= 1
