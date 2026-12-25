const _env = (import.meta as unknown as { env?: Record<string, string | boolean> }).env;
export const API_BASE =
  typeof _env?.VITE_API_BASE_URL === "string" && _env.VITE_API_BASE_URL.trim()
    ? _env.VITE_API_BASE_URL.trim().replace(/\/+$/, "")
    : _env?.DEV
    ? ""
    : "https://sidelane-nagpur-api-f747f6a27835.herokuapp.com";

export const STREETVIEW_CDN_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_STREETVIEW_BASE_URL ||
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_STREETVIEW_CDN_URL ||
  "https://cxyliqqhxjkekaniitut.supabase.co/storage/v1/object/public/street-view-images";

/** Resolve street-view relative paths to Supabase Storage CDN. */
export function resolveStreetViewUrl(relPath?: string): string {
  if (!relPath) return "";
  const clean = relPath.trim();
  if (!clean) return "";
  if (clean.startsWith("http://") || clean.startsWith("https://")) return clean;
  const objectPath = clean.replace(/^\/+/, "").replace(/^street_view_images\//, "");
  if (!objectPath) return "";
  return `${STREETVIEW_CDN_BASE.replace(/\/+$/, "")}/${objectPath}`;
}

export interface OperatingHoursRule {
  start_min: number;
  end_min: number;
  mode: string;
  allowed: string[];
  label: string;
}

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
  vehicle_fit?: "2W_ONLY" | "COMPACT_4W" | "ALL_4W_SUV";
  curb_use_mode?: string;
  active_curb_mode?: string;
  active_allowed_vehicles?: string[];
  active_window_label?: string;
  operating_hours_rules?: OperatingHoursRule[];
  lighting_proxy?: string;
  nearby_pois?: string;
  data_classification?: string;
  local_streetview_front?: string;
  local_streetview_side?: string;
  occupancy_state?: "AVAILABLE" | "FILLING" | "FULL" | "UNKNOWN";
  occupancy_pct?: number | null;
  occupancy_is_stale?: boolean;
  uses_hourly_prior?: boolean;
  hourly_prior_pct?: number | null;
  hourly_prior_label?: string;
}

export async function fetchNearbyParking(
  lat: number,
  lon: number,
  vehicle: "2W" | "4W" | "LOADING",
  maxWalkM = 600,
  opts?: { hourIst?: number; curbMode?: string }
): Promise<{ demo_mode: boolean; count: number; results: ParkingCandidate[] }> {
  const qs = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    vehicle,
    max_walk_m: String(maxWalkM),
    limit: "12",
  });
  if (opts?.hourIst !== undefined) qs.set("hour_ist", String(opts.hourIst));
  if (opts?.curbMode && opts.curbMode !== "ALL") qs.set("curb_mode", opts.curbMode);
  const res = await fetch(`${API_BASE}/api/v1/parking/nearby?${qs.toString()}`);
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

export async function postSpotStillOccupied(payload: {
  parking_id: string;
  session_token: string;
}): Promise<{ status: string; parking_id: string; state: string; occupancy_pct: number }> {
  const res = await fetch(`${API_BASE}/api/v1/occupancy/spot-still-occupied`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Spot occupied error ${res.status}`);
  return res.json();
}

export async function postGateBlockAlert(payload: {
  parking_id: string;
  bay_code?: string;
  note?: string;
}): Promise<{ status: string; parking_id: string; bay_code: string; grace_minutes: number; overstay_timer_frozen: boolean }> {
  const res = await fetch(`${API_BASE}/api/v1/occupancy/gate-block-alert`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Gate alert error ${res.status}`);
  return res.json();
}

export async function postNavIntent(payload: {
  parking_id: string;
  session_token: string;
}): Promise<{ status: string; expected_stay_ttl_min: number; driver_reporting_required: boolean }> {
  const res = await fetch(`${API_BASE}/api/v1/occupancy/nav-intent`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Nav intent error ${res.status}`);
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

export interface PartnerRequestItem {
  request_id: string;
  full_name: string;
  contact: string;
  role: "shopkeeper" | "watchman";
  zone: string;
  lane_or_compound_name: string;
  consent_note?: string;
  status: "Pending_Field_Audit" | "Approved" | "Rejected";
  reviewed_by?: string | null;
  created_at?: string;
}

export async function fetchPartnerRequests(token: string): Promise<{
  count: number;
  requests: PartnerRequestItem[];
}> {
  const res = await fetch(`${API_BASE}/api/v1/auth/partner-requests`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Partner requests error ${res.status}`);
  return res.json();
}

export async function decidePartnerRequest(
  requestId: string,
  decision: "Approved" | "Rejected",
  token: string
): Promise<{
  request_id: string;
  status: string;
  reviewed_by: string;
  login_id?: string;
  temp_pin?: string;
}> {
  const res = await fetch(`${API_BASE}/api/v1/auth/partner-requests/${encodeURIComponent(requestId)}/decision`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ decision }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`${res.status}: ${err.detail || "Decision error"}`);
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

export interface FeedbackItem {
  feedback_id: string;
  category: "Suggest New Lane" | "App Bug / UX" | "Wrong Rate / Sign";
  location: string;
  message: string;
  contact?: string;
  status: string;
  created_at?: string;
}

export async function submitAppFeedback(payload: {
  category: "Suggest New Lane" | "App Bug / UX" | "Wrong Rate / Sign";
  location: string;
  message: string;
  contact?: string;
}): Promise<{ feedback_id: string; status: string; message: string }> {
  const res = await fetch(`${API_BASE}/api/v1/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Feedback error ${res.status}`);
  }
  return res.json();
}

export async function fetchAppFeedback(token: string): Promise<{
  count: number;
  items: FeedbackItem[];
}> {
  const res = await fetch(`${API_BASE}/api/v1/feedback`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Feedback inbox error ${res.status}`);
  return res.json();
}
