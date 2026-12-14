from fastapi.testclient import TestClient

from app.db.store import store
from app.main import app


def _client() -> TestClient:
    store.reset(demo_mode=True)
    return TestClient(app)


def test_rbac_blocks_unauthenticated_and_nmc_viewer_audits():
    client = _client()
    pid = next(iter(store.locations))

    # Unauthenticated -> 401
    r_unauth = client.post(
        f"/api/v1/verification/{pid}/audit",
        json={"new_status": "Field_Verified"},
    )
    assert r_unauth.status_code == 401

    # nmc_viewer -> 403
    tok_nmc = client.post(
        "/api/v1/auth/login",
        json={"email": "nmc@nagpur.gov.in", "password": "demo-password"},
    ).json()["access_token"]
    r_nmc = client.post(
        f"/api/v1/verification/{pid}/audit",
        headers={"Authorization": f"Bearer {tok_nmc}"},
        json={"new_status": "Field_Verified"},
    )
    assert r_nmc.status_code == 403

    # admin -> 200
    tok_admin = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@sidelane.nagpur", "password": "demo-password"},
    ).json()["access_token"]
    r_ok = client.post(
        f"/api/v1/verification/{pid}/audit",
        headers={"Authorization": f"Bearer {tok_admin}"},
        json={"new_status": "Field_Verified", "confirmed_usable_width_m": 6.8},
    )
    assert r_ok.status_code == 200
    assert r_ok.json()["verification_status"] == "Field_Verified"


def test_geo_guard_outside_nagpur_returns_empty():
    client = _client()
    # Mumbai coordinates should return 0 Nagpur side-lanes
    r = client.get("/api/v1/parking/nearby?lat=19.0760&lon=72.8777&vehicle=2W")
    assert r.status_code == 200
    assert r.json()["count"] == 0
