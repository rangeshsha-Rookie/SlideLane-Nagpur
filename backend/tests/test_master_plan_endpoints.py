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


def test_flex_zone_morning_loading_and_evening_2w_shift():
    store.reset(demo_mode=True)
    with TestClient(app) as client:
        # Morning (08:30 AM IST): active LOADING_BAY slots surface for Zepto/Blinkit/shop delivery
        morn = client.get(
            "/api/v1/parking/nearby?lat=21.1436&lon=79.0835&vehicle=4W&max_walk_m=800&hour_ist=8.5&curb_mode=LOADING_BAY&limit=20"
        )
        assert morn.status_code == 200
        morn_rows = morn.json()["results"]
        assert len(morn_rows) > 0
        assert any(r["active_curb_mode"] == "LOADING_BAY" for r in morn_rows)

        # Evening Peak (07:30 PM IST): FLEX_ZONE lanes shift to 2W-only PUDO & are excluded for 4W
        eve_4w = client.get(
            "/api/v1/parking/nearby?lat=21.1436&lon=79.0835&vehicle=4W&max_walk_m=800&hour_ist=19.5&limit=30"
        )
        eve_2w = client.get(
            "/api/v1/parking/nearby?lat=21.1436&lon=79.0835&vehicle=2W&max_walk_m=800&hour_ist=19.5&limit=30"
        )
        assert eve_4w.status_code == 200 and eve_2w.status_code == 200
        assert not any(r["curb_use_mode"] == "FLEX_ZONE" for r in eve_4w.json()["results"])
        assert any(
            r["curb_use_mode"] == "FLEX_ZONE" and r["active_curb_mode"] == "PUDO_DROP_OFF"
            for r in eve_2w.json()["results"]
        )


def test_add_lane_curb_mode_and_footprint():
    store.reset(demo_mode=True)
    with TestClient(app) as client:
        tok = _login(client, "admin@sidelane.nagpur")
        res = client.post(
            "/api/v1/verification/parking",
            json={
                "parking_name": "Zero Mile Zepto Bay",
                "zone": "Sitabuldi",
                "entrance_latitude": 21.148,
                "entrance_longitude": 79.081,
                "road_width_estimate_m": 6.2,
                "curb_use_mode": "LOADING_BAY",
                "max_vehicle_footprint": "2W_Only",
            },
            headers={"Authorization": f"Bearer {tok}"},
        )
        assert res.status_code == 200
        pid = res.json()["parking_id"]
        saved = store.locations[pid]
        assert saved["curb_use_mode"] == "LOADING_BAY"
        assert saved["allowed_vehicle_types"] == ["2W"]
        assert len(saved["operating_hours_rules"]) >= 3


def test_stale_lanes_surface_hourly_prior_estimated_data():
    store.reset(demo_mode=True)
    with TestClient(app) as client:
        # Ensure no live/hydrated reports mask the stale-lane hourly prior fallback
        store.occupancy_reports.clear()
        store.entry_exit_events.clear()
        res = client.get(
            "/api/v1/parking/nearby?lat=21.1436&lon=79.0835&vehicle=2W&max_walk_m=600&hour_ist=18.5&limit=5"
        )
        assert res.status_code == 200
        rows = res.json()["results"]
        assert len(rows) > 0
        first = rows[0]
        assert first["uses_hourly_prior"] is True
        assert first["hourly_prior_pct"] >= 60.0
        assert "Estimated Data" in first["hourly_prior_label"]


def test_feedback_submit_and_admin_inbox():
    store.reset(demo_mode=True)
    with TestClient(app) as client:
        sub = client.post(
            "/api/v1/feedback",
            json={
                "category": "Suggest New Lane",
                "location": "Behind Bata, Sitabuldi",
                "message": "Wide lit lane empty after 6 PM",
            },
        )
        assert sub.status_code == 200
        fid = sub.json()["feedback_id"]
        assert fid.startswith("FB-")

        # Unauthenticated read rejected
        assert client.get("/api/v1/feedback").status_code == 401

        tok = _login(client, "admin@sidelane.nagpur")
        inbox = client.get("/api/v1/feedback", headers={"Authorization": f"Bearer {tok}"})
        assert inbox.status_code == 200
        assert any(i["feedback_id"] == fid for i in inbox.json()["items"])
