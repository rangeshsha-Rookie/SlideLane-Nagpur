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
  local_streetview_front?: string;
  local_streetview_side?: string;
  occupancy_state?: "AVAILABLE" | "FILLING" | "FULL" | "UNKNOWN";
  occupancy_pct?: number | null;
  occupancy_is_stale?: boolean;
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

export interface StaffSession {
  access_token: string;
  role: string;
  zone: string;
  email: string;
}

export async function loginStaff(email: string, password: string): Promise<StaffSession> {
  const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Login error ${res.status}`);
  }
  const data = await res.json();
  return { ...data, email };
}

export async function auditParkingLocation(
  parkingId: string,
  payload: {
    new_status: "Field_Verified" | "Remote_Screened" | "Rejected";
    confirmed_usable_width_m?: number;
    notes?: string;
  },
  token: string
) {
  const res = await fetch(`${API_BASE}/api/v1/verification/${parkingId}/audit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`${res.status}: ${err.detail || "Audit error"}`);
  }
  return res.json();
}

export async function fetchImpactAnalytics() {
  const res = await fetch(`${API_BASE}/api/v1/analytics/impact`);
  if (!res.ok) throw new Error(`Impact error ${res.status}`);
  return res.json();
}

export async function fetchGisLayers(): Promise<{
  lanes: Array<{
    parking_id: string;
    parking_name: string;
    zone: string;
    lat: number;
    lon: number;
    verification_status: string;
    quarantined: boolean;
  }>;
  traffic_corridors: Array<{ name: string; coordinates: Array<[number, number]> }>;
}> {
  const res = await fetch(`${API_BASE}/api/v1/analytics/gis`);
  if (!res.ok) throw new Error(`GIS error ${res.status}`);
  return res.json();
}

export async function patchComplaint(
  complaintId: string,
  payload: { status: "OPEN" | "UNDER_REVIEW" | "RESOLVED" | "DISMISSED"; clear_quarantine?: boolean },
  token: string
) {
  const res = await fetch(`${API_BASE}/api/v1/complaints/${complaintId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`${res.status}: ${err.detail || "Triage error"}`);
  }
  return res.json();
}

export async function createStaffUser(
  payload: { full_name: string; role: "shopkeeper" | "watchman" | "verifier" | "admin"; zone: string },
  token: string
) {
  const res = await fetch(`${API_BASE}/api/v1/auth/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`${res.status}: ${err.detail || "Create user error"}`);
  }
  return res.json();
}

export async function fetchAuditLogs(): Promise<{
  total: number;
  logs: Array<{ id: string; action: string; parking_id: string; actor: string; created_at: string }>;
}> {
  const res = await fetch(`${API_BASE}/api/v1/verification/audit-logs`);
  if (!res.ok) throw new Error(`Audit log error ${res.status}`);
  return res.json();
}

export async function partnerSignup(payload: {
  full_name: string;
  contact: string;
  role: "shopkeeper" | "watchman";
  zone: string;
  lane_or_compound_name: string;
  consent_note?: string;
}): Promise<{ request_id: string; status: string; message: string }> {
  const res = await fetch(`${API_BASE}/api/v1/auth/partner-signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Signup error ${res.status}`);
  }
  return res.json();
}

export async function fetchWatchmanSummary(parkingId?: string): Promise<{
  parking_id: string;
  total_passes_issued: number;
  total_revenue_inr: number;
  watchman_share_inr: number;
  net_active_delta: number;
  recent_passes: Array<{ parking_id: string; vehicle_type: string; amount_inr: number; issued_at: string }>;
}> {
  const q = parkingId ? `?parking_id=${encodeURIComponent(parkingId)}` : "";
  const res = await fetch(`${API_BASE}/api/v1/occupancy/watchman-summary${q}`);
  if (!res.ok) throw new Error(`Watchman summary error ${res.status}`);
  return res.json();
}
