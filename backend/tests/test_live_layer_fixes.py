from fastapi.testclient import TestClient

from app.db.store import store
from app.main import app


def test_shopkeeper_one_tap_overrides_previous_full_and_clears_block():
    store.reset(demo_mode=True)
    client = TestClient(app)
    pid = next(iter(store.locations.keys()))

    r_full = client.post(
        "/api/v1/occupancy/report",
        json={
            "parking_id": pid,
            "reported_pct": 95.0,
            "reporter_role": "shopkeeper",
            "session_token": "shop-1-full",
        },
    )
    assert r_full.status_code == 200
    assert r_full.json()["state"] == "FULL"
    assert r_full.json()["occupancy_pct"] == 95.0

    # Block lane via shopkeeper complaint
    r_blk = client.post(
        "/api/v1/complaints",
        json={
            "parking_id": pid,
            "category": "Blocked_Encroached",
            "reporter_role": "shopkeeper",
            "session_token": "shop-1-blk",
            "note": "Test block",
        },
    )
    assert r_blk.status_code == 200
    assert r_blk.json()["quarantined"] is True

    # Tapping OPEN (20%) must immediately override 95% and clear quarantine
    r_open = client.post(
        "/api/v1/occupancy/report",
        json={
            "parking_id": pid,
            "reported_pct": 20.0,
            "reporter_role": "shopkeeper",
            "session_token": "shop-1-open",
        },
    )
    assert r_open.status_code == 200
    assert r_open.json()["state"] == "AVAILABLE"
    assert r_open.json()["occupancy_pct"] == 20.0
    assert store.locations[pid].get("temporarily_blocked_until") is None


def test_websocket_broadcasts_on_occupancy_report():
    store.reset(demo_mode=True)
    client = TestClient(app)
    pid = "SL-CAND-004"  # zone is "Sitabuldi", frontend connects to "ZONE-SIT"

    with client.websocket_connect("/ws/occupancy/ZONE-SIT") as ws:
        hello = ws.receive_json()
        assert hello["event"] == "connected"
        assert hello["zone_id"] == "ZONE-SIT"

        r = client.post(
            "/api/v1/occupancy/report",
            json={
                "parking_id": pid,
                "reported_pct": 70.0,
                "reporter_role": "shopkeeper",
                "session_token": "shop-ws-test",
            },
        )
        assert r.status_code == 200

        evt = ws.receive_json()
        assert evt["event"] == "occupancy_updated"
        assert evt["parking_id"] == pid
        assert evt["state"] == "FILLING"
        assert evt["occupancy_pct"] == 70.0


def test_spot_still_occupied_and_gate_block_alert_and_checkout():
    store.reset(demo_mode=True)
    client = TestClient(app)
    pid = next(iter(store.locations.keys()))

    # Check in then check out should expire the check-in signal
    r_in = client.post(
        "/api/v1/occupancy/events",
        json={"parking_id": pid, "event_type": "CHECK_IN", "vehicle_type": "2W", "session_token": "drv-step2-1"},
    )
    assert r_in.status_code == 200
    r_out = client.post(
        "/api/v1/occupancy/events",
        json={"parking_id": pid, "event_type": "CHECK_OUT", "vehicle_type": "2W", "session_token": "drv-step2-1"},
    )
    assert r_out.status_code == 200

    # Spot still occupied locks FULL
    r_occ = client.post(
        "/api/v1/occupancy/spot-still-occupied",
        json={"parking_id": pid, "session_token": "drv-step2-2"},
    )
    assert r_occ.status_code == 200
    assert r_occ.json()["state"] == "FULL"

    # Gate-block alert sends 5-min grace & freezes timer
    r_gate = client.post(
        "/api/v1/occupancy/gate-block-alert",
        json={"parking_id": pid, "bay_code": "#SIT-04"},
    )
    assert r_gate.status_code == 200
    assert r_gate.json()["overstay_timer_frozen"] is True
    assert r_gate.json()["grace_minutes"] == 5


def test_omf_cds_endpoints_and_metro_nodes():
    store.reset(demo_mode=True)
    client = TestClient(app)

    r_curbs = client.get("/api/v1/cds/curbs?limit=100")
    assert r_curbs.status_code == 200
    data = r_curbs.json()
    assert data["cds_version"] == "1.0-nagpur"
    assert any(c["curb_zone_id"] == "SL-METRO-05" for c in data["curbs"])
    assert any(c["curb_zone_id"] == "SL-METRO-06" for c in data["curbs"])

    r_metrics = client.get("/api/v1/cds/metrics")
    assert r_metrics.status_code == 200
    assert len(r_metrics.json()["zones"]) >= 3


def test_zero_driver_report_passive_nav_intent():
    store.reset(demo_mode=True)
    client = TestClient(app)
    pid = next(iter(store.locations.keys()))

    r = client.post(
        "/api/v1/occupancy/nav-intent",
        json={"parking_id": pid, "session_token": "drv-silent-1"},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["driver_reporting_required"] is False
    assert body["expected_stay_ttl_min"] == 45
