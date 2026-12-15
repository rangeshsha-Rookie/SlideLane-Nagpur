from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_shopkeeper_watchman_login_and_partner_signup():
    # Shopkeeper and Watchman accounts sign in cleanly
    for email, expected_role in [
        ("shopkeeper@sidelane.nagpur", "shopkeeper"),
        ("watchman@sidelane.nagpur", "watchman"),
    ]:
        res = client.post("/api/v1/auth/login", json={"email": email, "password": "demo1234"})
        assert res.status_code == 200
        assert res.json()["role"] == expected_role

    # Partner signup logs Pending_Field_Audit request (never auto-live)
    signup = client.post(
        "/api/v1/auth/partner-signup",
        json={
            "full_name": "Ramesh Stationery",
            "contact": "9823012345",
            "role": "shopkeeper",
            "zone": "ZONE-SIT",
            "lane_or_compound_name": "Modi Lane #3 Gate",
        },
    )
    assert signup.status_code == 200
    body = signup.json()
    assert body["status"] == "Pending_Field_Audit"
    assert body["request_id"].startswith("REQ-")


def test_watchman_pass_summary_tracks_issued_passes():
    before = client.get("/api/v1/occupancy/watchman-summary", params={"parking_id": "NGP-SIT-001"})
    assert before.status_code == 200
    b = before.json()

    evt = client.post(
        "/api/v1/occupancy/events",
        json={
            "parking_id": "NGP-SIT-001",
            "event_type": "CHECK_IN",
            "vehicle_type": "4W",
            "session_token": "watchman-test-pass-1",
            "pass_issued_inr": 10,
        },
    )
    assert evt.status_code == 200

    after = client.get("/api/v1/occupancy/watchman-summary", params={"parking_id": "NGP-SIT-001"})
    assert after.status_code == 200
    a = after.json()
    assert a["total_passes_issued"] == b["total_passes_issued"] + 1
    assert a["total_revenue_inr"] == b["total_revenue_inr"] + 10
    assert a["watchman_share_inr"] == b["watchman_share_inr"] + 5
