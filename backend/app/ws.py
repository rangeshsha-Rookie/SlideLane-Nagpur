from fastapi import WebSocket


def normalize_zone_id(zone: str) -> str:
    z = (zone or "").strip()
    low = z.lower()
    if "sitabuldi" in low or z.upper() == "ZONE-SIT":
        return "ZONE-SIT"
    if "dharampeth" in low or z.upper() == "ZONE-DHA":
        return "ZONE-DHA"
    if "sadar" in low or z.upper() == "ZONE-SAD":
        return "ZONE-SAD"
    return z or "ZONE-SIT"


class ZoneConnectionManager:
    """In-memory WebSocket room manager for zone-level live occupancy updates."""

    def __init__(self) -> None:
        self.rooms: dict[str, list[WebSocket]] = {}

    async def connect(self, zone_id: str, ws: WebSocket) -> None:
        key = normalize_zone_id(zone_id)
        await ws.accept()
        self.rooms.setdefault(key, []).append(ws)

    def disconnect(self, zone_id: str, ws: WebSocket) -> None:
        key = normalize_zone_id(zone_id)
        if key in self.rooms and ws in self.rooms[key]:
            self.rooms[key].remove(ws)

    async def broadcast(self, zone_id: str, payload: dict) -> None:
        """Broadcast JSON payload to all clients in zone_id, pruning dead sockets."""
        key = normalize_zone_id(zone_id)
        targets = list(self.rooms.get(key, []))
        if not targets:
            return
        dead: list[WebSocket] = []
        for ws in targets:
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(key, ws)


ws_manager = ZoneConnectionManager()
