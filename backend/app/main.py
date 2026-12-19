from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.v1.analytics import router as analytics_router
from app.api.v1.auth import router as auth_router
from app.api.v1.complaints import router as complaints_router
from app.api.v1.feedback import router as feedback_router
from app.api.v1.occupancy import router as occupancy_router
from app.api.v1.verification import router as verification_router
from app.config import settings
from app.db.repository import ensure_seed_data, hydrate_store_from_db
from app.db.session import probe_database
from app.db.store import store
from app.services.recommender import rank_parking_candidates


@asynccontextmanager
async def lifespan(app_inst: FastAPI):
    store.reset(demo_mode=settings.DEMO_MODE)
    db_ok = await probe_database()
    app_inst.state.db_enabled = db_ok
    if db_ok:
        try:
            await ensure_seed_data(store)
            await hydrate_store_from_db(store)
        except Exception:
            pass
    yield


app = FastAPI(title=settings.APP_NAME, version=settings.APP_VERSION, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_REPO_ROOT = Path(__file__).resolve().parents[3]
for _sv_dir in (_REPO_ROOT / "street_view_images", _REPO_ROOT.parent / "street_view_images"):
    if _sv_dir.is_dir():
        app.mount("/street_view_images", StaticFiles(directory=str(_sv_dir)), name="street_view_images")
        break


class ZoneConnectionManager:
    def __init__(self) -> None:
        self.rooms: dict[str, list[WebSocket]] = {}

    async def connect(self, zone_id: str, ws: WebSocket) -> None:
        await ws.accept()
        self.rooms.setdefault(zone_id, []).append(ws)

    def disconnect(self, zone_id: str, ws: WebSocket) -> None:
        if zone_id in self.rooms and ws in self.rooms[zone_id]:
            self.rooms[zone_id].remove(ws)


ws_manager = ZoneConnectionManager()


@app.get("/health")
def health():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "demo_mode": settings.DEMO_MODE,
        "db_enabled": getattr(app.state, "db_enabled", False),
        "seeded_locations": len(store.locations),
    }


@app.get("/api/v1/zones")
def list_zones():
    if not store.zones:
        store.reset(demo_mode=settings.DEMO_MODE)
    return {"count": len(store.zones), "zones": store.zones}


@app.get("/api/v1/parking/nearby")
def nearby_parking(
    lat: float = Query(..., description="User latitude"),
    lon: float = Query(..., description="User longitude"),
    vehicle: str = Query("2W", pattern="^(2W|4W|LOADING)$"),
    max_walk_m: float = Query(400.0, ge=50.0, le=2000.0),
    limit: int = Query(10, ge=1, le=50),
    hour_ist: float | None = Query(default=None, ge=0.0, le=24.0, description="Optional IST hour preview (e.g. 8.5, 14.0, 19.5)"),
    curb_mode: str | None = Query(default=None, description="Optional filter: EXPRESS_15M, PUDO_DROP_OFF, LOADING_BAY, FLEX_ZONE, PARKING"),
):
    if not store.locations:
        store.reset(demo_mode=settings.DEMO_MODE)
    ranked = rank_parking_candidates(
        list(store.locations.values()),
        user_lat=lat,
        user_lon=lon,
        vehicle_type=vehicle,
        max_walk_m=max_walk_m,
        include_remote_screened_demo=settings.DEMO_MODE,
        hour_ist=hour_ist,
        curb_mode=curb_mode,
    )
    return {
        "demo_mode": settings.DEMO_MODE,
        "count": len(ranked[:limit]),
        "results": ranked[:limit],
    }


app.include_router(auth_router)
app.include_router(verification_router)
app.include_router(occupancy_router)
app.include_router(complaints_router)
app.include_router(feedback_router)
app.include_router(analytics_router)


@app.websocket("/ws/occupancy/{zone_id}")
async def occupancy_ws(websocket: WebSocket, zone_id: str):
    await ws_manager.connect(zone_id, websocket)
    try:
        await websocket.send_json({"event": "connected", "zone_id": zone_id})
        while True:
            msg = await websocket.receive_text()
            await websocket.send_json({"event": "ack", "zone_id": zone_id, "echo": msg})
    except WebSocketDisconnect:
        ws_manager.disconnect(zone_id, websocket)
