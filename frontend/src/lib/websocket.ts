import { API_BASE } from "./api";

export function connectZoneOccupancyStream(
  zoneId: string,
  onMessage: (payload: unknown) => void,
  onFallbackPoll: () => void
): () => void {
  let ws: WebSocket | null = null;
  let pollTimer: number | null = null;
  let reconnectTimer: number | null = null;
  let closed = false;

  const startPolling = () => {
    if (pollTimer !== null) return;
    pollTimer = window.setInterval(() => {
      if (!closed) onFallbackPoll();
    }, 15000);
  };

  const stopPolling = () => {
    if (pollTimer !== null) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  };

  const openSocket = () => {
    if (closed) return;
    try {
      const wsBase = (API_BASE || window.location.origin).replace(/^http/, "ws");
      const wsUrl = `${wsBase}/ws/occupancy/${encodeURIComponent(zoneId)}`;
      ws = new WebSocket(wsUrl);
      ws.onopen = () => stopPolling();
      ws.onmessage = (evt) => {
        try {
          onMessage(JSON.parse(evt.data));
        } catch {
          // ignore malformed frames
        }
      };
      ws.onerror = () => startPolling();
      ws.onclose = () => {
        if (!closed) {
          startPolling();
          reconnectTimer = window.setTimeout(openSocket, 5000);
        }
      };
    } catch {
      startPolling();
    }
  };

  openSocket();

  return () => {
    closed = true;
    if (ws) ws.close();
    stopPolling();
    if (reconnectTimer !== null) clearTimeout(reconnectTimer);
  };
}
