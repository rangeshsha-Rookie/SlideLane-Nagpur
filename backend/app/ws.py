from fastapi import WebSocket


class ZoneConnectionManager:
    """In-memory WebSocket room manager for zone-level live occupancy updates."""

    def __init__(self) -> None:
        self.rooms: dict[str, list[WebSocket]] = {}

    async def connect(self, zone_id: str, ws: WebSocket) -> None:
        await ws.accept()
        self.rooms.setdefault(zone_id, []).append(ws)

    def disconnect(self, zone_id: str, ws: WebSocket) -> None:
        if zone_id in self.rooms and ws in self.rooms[zone_id]:
            self.rooms[zone_id].remove(ws)

    async def broadcast(self, zone_id: str, payload: dict) -> None:
        """Broadcast JSON payload to all clients in zone_id, pruning dead sockets."""
        targets = list(self.rooms.get(zone_id, []))
        if not targets:
            return
        dead: list[WebSocket] = []
        for ws in targets:
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(zone_id, ws)


ws_manager = ZoneConnectionManager()
