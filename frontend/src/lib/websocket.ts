import { API_BASE } from "./api";

export function connectZoneOccupancyStream(
  zoneId: string,
  onMessage: (payload: unknown) => void,
  onFallbackPoll: () => void
): () => void {
  let ws: WebSocket | null = null;
  let pollTimer: number | null = null;
  let closed = false;

  const startPolling = () => {
    if (pollTimer !== null) return;
    pollTimer = window.setInterval(() => {
      if (!closed) onFallbackPoll();
    }, 30000);
  };

  try {
    const wsBase = (API_BASE || window.location.origin).replace(/^http/, "ws");
    const wsUrl = `${wsBase}/ws/occupancy/${encodeURIComponent(zoneId)}`;
    ws = new WebSocket(wsUrl);
    ws.onmessage = (evt) => {
      try {
        onMessage(JSON.parse(evt.data));
      } catch {
        // ignore malformed frames
      }
    };
    ws.onerror = () => startPolling();
    ws.onclose = () => {
      if (!closed) startPolling();
    };
  } catch {
    startPolling();
  }

  return () => {
    closed = true;
    if (ws) ws.close();
    if (pollTimer !== null) clearInterval(pollTimer);
  };
}
