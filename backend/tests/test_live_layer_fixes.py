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
    pid = next(iter(store.locations.keys()))
    zone_id = str(store.locations[pid].get("zone") or "ZONE-SIT")

    with client.websocket_connect(f"/ws/occupancy/{zone_id}") as ws:
        hello = ws.receive_json()
        assert hello["event"] == "connected"
        assert hello["zone_id"] == zone_id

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
