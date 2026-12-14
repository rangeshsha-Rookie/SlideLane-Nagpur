export const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL ||
  "http://localhost:8000";

export interface ParkingCandidate {
  parking_id: string;
  parking_name: string;
  zone: string;
  parking_type: string;
  verification_status: string;
  legal_status: string;
  allowed_vehicle_types: string[];
  entrance_latitude: number;
  entrance_longitude: number;
  walking_distance_m: number;
  walk_back_minutes: number;
  rank_score: number;
  suitability_score: number;
  road_width_estimate_m?: number;
  lighting_proxy?: string;
  nearby_pois?: string;
  data_classification?: string;
}

export async function fetchNearbyParking(
  lat: number,
  lon: number,
  vehicle: "2W" | "4W",
  maxWalkM = 600
): Promise<{ demo_mode: boolean; count: number; results: ParkingCandidate[] }> {
  const res = await fetch(
    `${API_BASE}/api/v1/parking/nearby?lat=${lat}&lon=${lon}&vehicle=${vehicle}&max_walk_m=${maxWalkM}&limit=12`
  );
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}

export async function postDriverEvent(payload: {
  parking_id: string;
  event_type: "CHECK_IN" | "CHECK_OUT";
  vehicle_type: "2W" | "4W";
  session_token: string;
  pass_issued_inr?: number;
}) {
  const res = await fetch(`${API_BASE}/api/v1/occupancy/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Event error ${res.status}`);
  return res.json();
}

export async function postOccupancyReport(payload: {
  parking_id: string;
  reported_pct: number;
  reporter_role: "driver" | "shopkeeper" | "paid_attendant" | "verified_surveyor";
  session_token: string;
}) {
  const res = await fetch(`${API_BASE}/api/v1/occupancy/report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Report error ${res.status}`);
  }
  return res.json();
}

export async function postComplaint(payload: {
  parking_id: string;
  category: "Blocked_Encroached" | "Unsafe_Dark" | "Overcharging" | "Signage_Conflict";
  reporter_role: "driver" | "shopkeeper" | "verified_surveyor";
  session_token: string;
  note?: string;
}) {
  const res = await fetch(`${API_BASE}/api/v1/complaints`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Complaint error ${res.status}`);
  return res.json();
}

export async function fetchComplaints() {
  const res = await fetch(`${API_BASE}/api/v1/complaints`);
  if (!res.ok) throw new Error(`Complaints error ${res.status}`);
  return res.json();
}

export async function fetchZoneAnalytics() {
  const res = await fetch(`${API_BASE}/api/v1/analytics/zones`);
  if (!res.ok) throw new Error(`Analytics error ${res.status}`);
  return res.json();
}
