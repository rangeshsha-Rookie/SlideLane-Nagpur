import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import {
  fetchNearbyParking,
  postComplaint,
  postDriverEvent,
  type ParkingCandidate,
} from "../lib/api";
import {
  cacheBays,
  clearParkedPin,
  getOrCreateSessionToken,
  loadCachedBays,
  loadParkedPin,
  saveParkedPin,
  type SavedSpotPin,
} from "../lib/offlineCache";
import { connectZoneOccupancyStream } from "../lib/websocket";

const HUBS: Record<string, { label: string; lat: number; lon: number }> = {
  "ZONE-SIT": { label: "Sitabuldi (Main Rd / Modi No. 1-3)", lat: 21.1436, lon: 79.0835 },
  "ZONE-DHA": { label: "Dharampeth (WHC Rd / Shankar Nagar)", lat: 21.1408, lon: 79.063 },
  "ZONE-SAD": { label: "Sadar (Mount Rd / Mangalwari)", lat: 21.1586, lon: 79.0808 },
};

export default function DriverMapPage() {
  const params = new URLSearchParams(window.location.search);
  const initialHub = HUBS[params.get("hub") || ""] ? (params.get("hub") as string) : "ZONE-SIT";
  const initialVeh = params.get("vehicle") === "4W" ? "4W" : "2W";

  const [hub, setHub] = useState<string>(initialHub);
  const [vehicle, setVehicle] = useState<"2W" | "4W">(initialVeh);
  const [bays, setBays] = useState<ParkingCandidate[]>([]);
  const [demoMode, setDemoMode] = useState<boolean>(true);
  const [statusMsg, setStatusMsg] = useState<string>("Loading side-lane bays...");
  const [pin, setPin] = useState<SavedSpotPin | null>(loadParkedPin());
  const [nowMs, setNowMs] = useState<number>(Date.now());

  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  const loadBays = async () => {
    const center = HUBS[hub];
    try {
      const data = await fetchNearbyParking(center.lat, center.lon, vehicle, 650);
      setBays(data.results);
      setDemoMode(data.demo_mode);
      cacheBays(data.results);
      setStatusMsg(`Found ${data.count} side-lane candidates within 650m walk.`);
    } catch {
      const cached = loadCachedBays();
      setBays(cached);
      setStatusMsg("Offline fallback: showing cached bays from localStorage.");
    }
  };

  useEffect(() => {
    loadBays();
    const stopStream = connectZoneOccupancyStream(
      hub,
      () => loadBays(),
      () => loadBays()
    );
    return stopStream;
  }, [hub, vehicle]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!mapRef.current) {
      mapRef.current = L.map("driver-leaflet-map").setView([HUBS[hub].lat, HUBS[hub].lon], 16);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(mapRef.current);
      layerRef.current = L.layerGroup().addTo(mapRef.current);
    } else {
      mapRef.current.setView([HUBS[hub].lat, HUBS[hub].lon], 16);
    }

    if (layerRef.current) {
      layerRef.current.clearLayers();
      bays.forEach((b, i) => {
        const m = L.circleMarker([b.entrance_latitude, b.entrance_longitude], {
          radius: i === 0 ? 10 : 7,
          fillColor: i === 0 ? "#10b981" : "#3b82f6",
          color: "#fff",
          weight: 2,
          fillOpacity: 0.9,
        }).bindPopup(
          `<b>#${i + 1} ${b.parking_name}</b><br/>Walk: ${b.walking_distance_m}m (${b.walk_back_minutes} min)<br/>Score: ${b.suitability_score}/100`
        );
        layerRef.current?.addLayer(m);
      });
    }
  }, [bays, hub]);

  const handleParkHere = async (bay: ParkingCandidate) => {
    const token = getOrCreateSessionToken();
    try {
      await postDriverEvent({
        parking_id: bay.parking_id,
        event_type: "CHECK_IN",
        vehicle_type: vehicle,
        session_token: token,
      });
    } catch {
      // still save local pin
    }
    const now = Date.now();
    const newPin: SavedSpotPin = {
      parking_id: bay.parking_id,
      parking_name: bay.parking_name,
      lat: bay.entrance_latitude,
      lon: bay.entrance_longitude,
      vehicle,
      parked_at_ms: now,
      expires_at_ms: now + 120 * 60 * 1000,
    };
    saveParkedPin(newPin);
    setPin(newPin);
  };

  const handleLeaveSpot = async () => {
    if (!pin) return;
    try {
      await postDriverEvent({
        parking_id: pin.parking_id,
        event_type: "CHECK_OUT",
        vehicle_type: pin.vehicle,
        session_token: getOrCreateSessionToken(),
      });
    } catch {
      // clear locally regardless
    }
    clearParkedPin();
    setPin(null);
  };

  const handleReroute = async (bay: ParkingCandidate) => {
    try {
      await postComplaint({
        parking_id: bay.parking_id,
        category: "Blocked_Encroached",
        reporter_role: "driver",
        session_token: getOrCreateSessionToken(),
        note: "Reported Full/Blocked from Driver Reroute",
      });
    } catch {
      // ignore network error
    }
    setBays((prev) => prev.filter((x) => x.parking_id !== bay.parking_id));
    setStatusMsg(`Rerouted away from ${bay.parking_name} — showing next best side-lane.`);
  };

  const minsElapsed = pin ? Math.floor((nowMs - pin.parked_at_ms) / 60000) : 0;
  const slabAlert = pin && minsElapsed >= 105;

  return (
    <div className="page-grid">
      <div className="panel">
        <div className="row-between">
          <h2>Side-Lane Finder (Module 1)</h2>
          {demoMode && <span className="badge warn">DEMO_MODE / Remote_Screened</span>}
        </div>

        <div className="controls-row">
          <select value={hub} onChange={(e) => setHub(e.target.value)}>
            {Object.entries(HUBS).map(([id, h]) => (
              <option key={id} value={id}>
                {h.label}
              </option>
            ))}
          </select>
          <button
            className={vehicle === "2W" ? "btn primary" : "btn"}
            onClick={() => setVehicle("2W")}
          >
            2W Scooter
          </button>
          <button
            className={vehicle === "4W" ? "btn primary" : "btn"}
            onClick={() => setVehicle("4W")}
          >
            4W Car
          </button>
          <span className="badge warn">15m Express</span>
          <span className="badge stale">PUDO 5m</span>
        </div>

        {pin && (
          <div className={slabAlert ? "card alert" : "card saved"}>
            <strong>Saved-Spot Pin: {pin.parking_name}</strong>
            <div className="rate-shield">
              Official NMC Rate Shield: ₹5 / 2 hrs • ₹10 Daily Cap • ₹100/mo Pass — NO EXTRA FEE
            </div>
            <div className="muted">
              2-Hr NMC Slab Timer: <b>{minsElapsed} / 120 min</b>{" "}
              {slabAlert ? "(Alert: Approaching 2-hr slab escalation!)" : "(Active)"}
            </div>
            <div className="actions-row">
              <a
                className="btn"
                href={`https://www.google.com/maps/dir/?api=1&destination=${pin.lat},${pin.lon}&travelmode=walking`}
                target="_blank"
                rel="noreferrer"
              >
                Walk-Back Compass
              </a>
              <button className="btn danger" onClick={handleLeaveSpot}>
                Leaving Spot (-1)
              </button>
            </div>
          </div>
        )}

        <p className="muted">{statusMsg}</p>

        <div className="cards-list">
          {bays.map((b, idx) => (
            <div key={b.parking_id} className="card">
              <div className="row-between">
                <div>
                  {idx === 0 && <span className="badge warn" style={{ marginRight: 6 }}>RANK #1</span>}
                  <strong>{b.parking_name}</strong>
                </div>
                <span className="badge ok">Score {b.suitability_score}</span>
              </div>
              <div className="muted">
                Walk: <b>{b.walking_distance_m}m</b> (~{b.walk_back_minutes} min) | Width: ~
                {b.road_width_estimate_m || 7.0}m |{" "}
                {(b.road_width_estimate_m || 7.0) < 6.5 ? "Compact 4W / 2W" : "All 4W / SUV OK"}
              </div>
              <div className="muted" style={{ fontWeight: 700, color: "#0F172A" }}>
                ₹5 / 2 hrs • ₹10 Daily Cap • ₹100/mo Pass
              </div>
              <div className="actions-row">
                <a
                  className="btn"
                  href={`https://www.google.com/maps/dir/?api=1&destination=${b.entrance_latitude},${b.entrance_longitude}&travelmode=driving`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Navigate Entrance
                </a>
                <button className="btn primary" onClick={() => handleParkHere(b)}>
                  I Parked Here (+1)
                </button>
                <button className="btn warn" onClick={() => handleReroute(b)}>
                  Full / Blocked — Show #2
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="map-box" id="driver-leaflet-map" />
    </div>
  );
}
