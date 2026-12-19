from fastapi.testclient import TestClient

from app.db.store import store
from app.main import app


def _fresh_client() -> TestClient:
    store.reset(demo_mode=True)
    return TestClient(app)


def test_seed_loader_populates_sorted_triaged_and_zones():
    client = _fresh_client()
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["seeded_locations"] >= 60
    assert "SL-CAND-007" not in store.locations
    assert "SL-CAND-019" not in store.locations
    assert store.locations["SL-CAND-004"]["allowed_vehicle_types"] == ["2W"]


def test_occupancy_report_and_15min_dedup():
    client = _fresh_client()
    nearby = client.get("/api/v1/parking/nearby?lat=21.1436&lon=79.0835&vehicle=2W").json()
    pid = nearby["results"][0]["parking_id"]

    r1 = client.post(
        "/api/v1/occupancy/report",
        json={"parking_id": pid, "reported_pct": 65.0, "reporter_role": "shopkeeper", "session_token": "shop-001"},
    )
    assert r1.status_code == 200
    assert r1.json()["state"] == "FILLING"

    r_dup = client.post(
        "/api/v1/occupancy/report",
        json={"parking_id": pid, "reported_pct": 80.0, "reporter_role": "shopkeeper", "session_token": "shop-001"},
    )
    assert r_dup.status_code == 429


def test_driver_checkin_ttl_and_checkout():
    client = _fresh_client()
    nearby = client.get("/api/v1/parking/nearby?lat=21.1436&lon=79.0835&vehicle=2W").json()
    pid = nearby["results"][0]["parking_id"]

    ci = client.post(
        "/api/v1/occupancy/events",
        json={"parking_id": pid, "event_type": "CHECK_IN", "vehicle_type": "2W", "session_token": "drv-111"},
    )
    assert ci.status_code == 200
    assert ci.json()["nmc_slab_timer_minutes"] == 120
    assert ci.json()["expires_at_utc"] is not None

    co = client.post(
        "/api/v1/occupancy/events",
        json={"parking_id": pid, "event_type": "CHECK_OUT", "vehicle_type": "2W", "session_token": "drv-111"},
    )
    assert co.status_code == 200
    assert co.json()["expires_at_utc"] is None


def test_two_report_circuit_breaker_quarantines_lane():
    client = _fresh_client()
    nearby_before = client.get("/api/v1/parking/nearby?lat=21.1436&lon=79.0835&vehicle=2W").json()
    pid = nearby_before["results"][0]["parking_id"]

    c1 = client.post(
        "/api/v1/complaints",
        json={"parking_id": pid, "category": "Blocked_Encroached", "reporter_role": "driver", "session_token": "drv-a"},
    )
    assert c1.status_code == 200
    assert c1.json()["quarantined"] is False

    c2 = client.post(
        "/api/v1/complaints",
        json={"parking_id": pid, "category": "Unsafe_Dark", "reporter_role": "driver", "session_token": "drv-b"},
    )
    assert c2.status_code == 200
    assert c2.json()["quarantined"] is True

    nearby_after = client.get("/api/v1/parking/nearby?lat=21.1436&lon=79.0835&vehicle=2W").json()
    assert all(item["parking_id"] != pid for item in nearby_after["results"])


def test_analytics_zones_and_detail():
    client = _fresh_client()
    ra = client.get("/api/v1/analytics/zones")
    assert ra.status_code == 200
    assert ra.json()["sfpark_target_kerb_occupancy_pct"] == "60-80%"
    assert len(ra.json()["zones"]) >= 3

    nearby = client.get("/api/v1/parking/nearby?lat=21.1436&lon=79.0835&vehicle=2W").json()
    pid = nearby["results"][0]["parking_id"]
    rd = client.get(f"/api/v1/parking/{pid}")
    assert rd.status_code == 200
    assert "live_occupancy" in rd.json()
