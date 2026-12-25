import type { ParkingCandidate } from "./api";

const BAYS_KEY = "sidelane_nagpur_cached_bays_v1";
const PIN_KEY = "sidelane_nagpur_saved_spot_v1";
const SESSION_KEY = "sidelane_nagpur_anon_session_v1";

export interface SavedSpotPin {
  parking_id: string;
  parking_name: string;
  lat: number;
  lon: number;
  vehicle: "2W" | "4W";
  parked_at_ms: number;
  expires_at_ms: number;
  duration_min?: number;
  curb_mode?: string;
  extended_once?: boolean;
  gate_frozen?: boolean;
}

export function getOrCreateSessionToken(): string {
  let tok = localStorage.getItem(SESSION_KEY);
  if (!tok) {
    tok = `drv-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(SESSION_KEY, tok);
  }
  return tok;
}

export function cacheBays(bays: ParkingCandidate[]): void {
  try {
    localStorage.setItem(BAYS_KEY, JSON.stringify(bays));
  } catch {
    // ignore storage quota errors
  }
}

export function loadCachedBays(): ParkingCandidate[] {
  try {
    const raw = localStorage.getItem(BAYS_KEY);
    return raw ? (JSON.parse(raw) as ParkingCandidate[]) : [];
  } catch {
    return [];
  }
}

export function saveParkedPin(pin: SavedSpotPin): void {
  localStorage.setItem(PIN_KEY, JSON.stringify(pin));
}

export function loadParkedPin(): SavedSpotPin | null {
  try {
    const raw = localStorage.getItem(PIN_KEY);
    if (!raw) return null;
    const pin = JSON.parse(raw) as SavedSpotPin;
    if (!pin.expires_at_ms || pin.expires_at_ms <= Date.now()) {
      localStorage.removeItem(PIN_KEY);
      return null;
    }
    return pin;
  } catch {
    return null;
  }
}

export function clearParkedPin(): void {
  localStorage.removeItem(PIN_KEY);
}
