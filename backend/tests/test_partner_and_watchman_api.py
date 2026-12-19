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

    # Unapproved contact cannot sign in yet
    pre_login = client.post(
        "/api/v1/auth/login",
        json={"email": "9823012345", "password": "demo1234"},
    )
    assert pre_login.status_code == 401

    # Verifier/Admin sees request in Partner Onboarding Queue and can approve it
    v_login = client.post(
        "/api/v1/auth/login",
        json={"email": "verifier@sidelane.nagpur", "password": "demo1234"},
    )
    v_token = v_login.json()["access_token"]
    reqs = client.get("/api/v1/auth/partner-requests", headers={"Authorization": f"Bearer {v_token}"})
    assert reqs.status_code == 200
    assert any(r["request_id"] == body["request_id"] for r in reqs.json()["requests"])

    dec = client.post(
        f"/api/v1/auth/partner-requests/{body['request_id']}/decision",
        json={"decision": "Approved"},
        headers={"Authorization": f"Bearer {v_token}"},
    )
    assert dec.status_code == 200
    dec_body = dec.json()
    assert dec_body["status"] == "Approved"
    assert dec_body["login_id"] == "9823012345"
    assert dec_body["temp_pin"].startswith("SL-")

    # Wrong PIN still rejected, issued Temp PIN logs in with exact role & zone
    bad_pin = client.post(
        "/api/v1/auth/login",
        json={"email": "9823012345", "password": "wrong-pin"},
    )
    assert bad_pin.status_code == 401

    partner_login = client.post(
        "/api/v1/auth/login",
        json={"email": "+91 98230 12345", "password": dec_body["temp_pin"]},
    )
    assert partner_login.status_code == 200
    assert partner_login.json()["role"] == "shopkeeper"
    assert partner_login.json()["zone"] == "ZONE-SIT"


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
