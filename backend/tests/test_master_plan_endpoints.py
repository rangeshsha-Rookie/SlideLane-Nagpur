from fastapi.testclient import TestClient

from app.db.store import store
from app.main import app


def _login(client: TestClient, email: str) -> str:
    r = client.post("/api/v1/auth/login", json={"email": email, "password": "demo1234"})
    assert r.status_code == 200
    return r.json()["access_token"]


def test_nearby_includes_live_occupancy_state_after_report():
    store.reset(demo_mode=True)
    with TestClient(app) as client:
        r0 = client.get("/api/v1/parking/nearby?lat=21.1436&lon=79.0835&vehicle=2W&limit=5")
        assert r0.status_code == 200
        first_id = r0.json()["results"][0]["parking_id"]

        rep = client.post(
            "/api/v1/occupancy/report",
            json={
                "parking_id": first_id,
                "reported_pct": 95,
                "reporter_role": "shopkeeper",
                "session_token": "shopkeeper-live-1",
            },
        )
        assert rep.status_code == 200

        r1 = client.get("/api/v1/parking/nearby?lat=21.1436&lon=79.0835&vehicle=2W&limit=25")
        matched = [x for x in r1.json()["results"] if x["parking_id"] == first_id][0]
        assert matched["occupancy_state"] == "FULL"


def test_complaint_patch_users_impact_gis_and_export():
    store.reset(demo_mode=True)
    with TestClient(app) as client:
        admin_tok = _login(client, "admin@sidelane.nagpur")
        nmc_tok = _login(client, "nmc@nagpur.gov.in")
        pid = next(iter(store.locations.keys()))

        c1 = client.post(
            "/api/v1/complaints",
            json={
                "parking_id": pid,
                "category": "Blocked_Encroached",
                "reporter_role": "shopkeeper",
                "session_token": "shop-blk-1",
            },
        )
        assert c1.status_code == 200
        cid = c1.json()["complaint_id"]
        assert c1.json()["quarantined"] is True

        # Non-admin/verifier cannot resolve
        r_forbid = client.patch(
            f"/api/v1/complaints/{cid}",
            json={"status": "RESOLVED", "clear_quarantine": True},
            headers={"Authorization": f"Bearer {nmc_tok}"},
        )
        assert r_forbid.status_code == 403

        r_ok = client.patch(
            f"/api/v1/complaints/{cid}",
            json={"status": "RESOLVED", "clear_quarantine": True},
            headers={"Authorization": f"Bearer {admin_tok}"},
        )
        assert r_ok.status_code == 200
        assert r_ok.json()["quarantine_cleared"] is True

        u = client.post(
            "/api/v1/auth/users",
            json={"full_name": "Ramesh", "role": "shopkeeper", "zone": "ZONE-SIT"},
            headers={"Authorization": f"Bearer {admin_tok}"},
        )
        assert u.status_code == 200

        logs = client.get("/api/v1/verification/audit-logs")
        assert logs.status_code == 200
        assert logs.json()["total"] >= 2

        imp = client.get("/api/v1/analytics/impact")
        assert imp.status_code == 200
        assert imp.json()["kerb_metres_freed_est"] > 0

        gis = client.get("/api/v1/analytics/gis")
        assert gis.status_code == 200
        assert len(gis.json()["lanes"]) > 0

        exp = client.get("/api/v1/analytics/export")
        assert exp.status_code == 200
        assert "zone,total_locations" in exp.text
