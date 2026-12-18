import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  AlertTriangle,
  Bike,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Layers,
  LocateFixed,
  Map as MapIcon,
  Moon,
  Navigation,
  Ruler,
  Share2,
  ShieldCheck,
  WifiOff,
  Zap,
} from "lucide-react";
import ActiveParkedView from "../components/ActiveParkedView";
import LaneDetailModal from "../components/LaneDetailModal";
import {
  API_BASE,
  fetchNearbyParking,
  postComplaint,
  postDriverEvent,
  type ParkingCandidate,
} from "../lib/api";
import type { TranslationSet } from "../lib/i18n";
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

const HUBS: Record<string, { label: string; shortLabel: string; lat: number; lon: number }> = {
  "ZONE-SIT": {
    label: "Sitabuldi (Main Rd / Modi No. 1-3)",
    shortLabel: "Sitabuldi (ZONE-SIT)",
    lat: 21.1436,
    lon: 79.0835,
  },
  "ZONE-DHA": {
    label: "Dharampeth (WHC Rd / Shankar Nagar)",
    shortLabel: "Dharampeth (ZONE-DHA)",
    lat: 21.1408,
    lon: 79.063,
  },
  "ZONE-SAD": {
    label: "Sadar (Mount Rd / Mangalwari)",
    shortLabel: "Sadar (ZONE-SAD)",
    lat: 21.1586,
    lon: 79.0808,
  },
};

const LANDMARK_ANCHORS: Array<{ name: string; zone: string; kind: string; lat: number; lon: number }> = [
  { name: "Variety Chowk (Pre-Choke Signal)", zone: "ZONE-SIT", kind: "Signal", lat: 21.1422, lon: 79.0825 },
  { name: "Jhansi Rani Square Metro", zone: "ZONE-SIT", kind: "Metro", lat: 21.1444, lon: 79.0797 },
  { name: "Zero Mile Freedom Park Metro", zone: "ZONE-SIT", kind: "Metro", lat: 21.1496, lon: 79.0805 },
  { name: "Eternity Mall / Sitabuldi Main", zone: "ZONE-SIT", kind: "Market", lat: 21.1428, lon: 79.0848 },
  { name: "West High Court Rd (Showroom Hub)", zone: "ZONE-DHA", kind: "Market", lat: 21.1408, lon: 79.063 },
  { name: "Shankar Nagar Square", zone: "ZONE-DHA", kind: "Signal", lat: 21.1355, lon: 79.0615 },
  { name: "Mount Rd / Liberty Chowk", zone: "ZONE-SAD", kind: "Market", lat: 21.1586, lon: 79.0808 },
];

const FALLBACK_BOUNDARY_COORDS: Array<[number, number]> = [
  [21.13, 79.054],
  [21.13, 79.092],
  [21.172, 79.092],
  [21.172, 79.054],
];

function isInsideNagpur(lat: number, lon: number): boolean {
  return lat >= 21.05 && lat <= 21.25 && lon >= 78.95 && lon <= 79.2;
}

function approxKmBetween(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

interface Props {
  t: TranslationSet;
}

export default function DriverMapPage({ t }: Props) {
  const params = new URLSearchParams(window.location.search);
  const initialHub = HUBS[params.get("hub") || ""] ? (params.get("hub") as string) : "ZONE-SIT";
  const initialVeh = params.get("vehicle") === "4W" ? "4W" : "2W";

  const [hub, setHub] = useState<string>(initialHub);
  const [vehicle, setVehicle] = useState<"2W" | "4W">(initialVeh);
  const [quickMode, setQuickMode] = useState<"ALL" | "EXPRESS" | "PUDO">("ALL");
  const [maxWalkM, setMaxWalkM] = useState<number>(650);
  const [bays, setBays] = useState<ParkingCandidate[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [detailBay, setDetailBay] = useState<ParkingCandidate | null>(null);
  const [demoMode, setDemoMode] = useState<boolean>(true);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string>("");
  const [pin, setPin] = useState<SavedSpotPin | null>(loadParkedPin());
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const [sheetExpanded, setSheetExpanded] = useState<boolean>(false);
  const [mapStyle, setMapStyle] = useState<"street" | "satellite">("street");
  const [showBoundary, setShowBoundary] = useState<boolean>(true);
  const [showLandmarks, setShowLandmarks] = useState<boolean>(true);
  const [userLoc, setUserLoc] = useState<{ lat: number; lon: number; accuracy: number } | null>(null);
  const [searchMode, setSearchMode] = useState<"hub" | "gps">("hub");

  const isUserInNagpur = userLoc ? isInsideNagpur(userLoc.lat, userLoc.lon) : false;
  const distToHubKm = userLoc
    ? approxKmBetween(userLoc.lat, userLoc.lon, HUBS[hub].lat, HUBS[hub].lon)
    : null;

  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const boundaryLayerRef = useRef<L.LayerGroup | null>(null);
  const landmarkLayerRef = useRef<L.LayerGroup | null>(null);
  const userLocLayerRef = useRef<L.LayerGroup | null>(null);

  const loadBays = async (walkRadius = maxWalkM) => {
    const useUserCoords = isUserInNagpur && searchMode === "gps" && userLoc !== null;
    const targetLat = useUserCoords ? userLoc!.lat : HUBS[hub].lat;
    const targetLon = useUserCoords ? userLoc!.lon : HUBS[hub].lon;
    try {
      const data = await fetchNearbyParking(targetLat, targetLon, vehicle, walkRadius);
      setBays(data.results);
      setDemoMode(data.demo_mode);
      setIsOffline(false);
      cacheBays(data.results);
      if (data.results.length && !selectedId) {
        setSelectedId(data.results[0].parking_id);
      }
    } catch {
      const cached = loadCachedBays();
      setBays(cached);
      setIsOffline(true);
    }
  };

  useEffect(() => {
    loadBays(maxWalkM);
    const stopStream = connectZoneOccupancyStream(
      hub,
      () => loadBays(maxWalkM),
      () => loadBays(maxWalkM)
    );
    return stopStream;
  }, [hub, vehicle, maxWalkM, searchMode, isUserInNagpur]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const visibleBays = useMemo(() => {
    let list = bays;
    if (quickMode === "EXPRESS") {
      const filtered = bays.filter((b) => b.walking_distance_m <= 250 || b.parking_type.includes("Express"));
      list = filtered.length ? filtered : bays.slice(0, 4);
    } else if (quickMode === "PUDO") {
      const filtered = bays.filter((b) => b.walking_distance_m <= 160);
      list = filtered.length ? filtered : bays.slice(0, 3);
    }
    return list;
  }, [bays, quickMode]);

  useEffect(() => {
    if (!mapRef.current) {
      mapRef.current = L.map("driver-leaflet-map", { zoomControl: true }).setView(
        [HUBS[hub].lat, HUBS[hub].lon],
        16
      );
      tileLayerRef.current = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap",
      }).addTo(mapRef.current);
      boundaryLayerRef.current = L.layerGroup().addTo(mapRef.current);
      landmarkLayerRef.current = L.layerGroup().addTo(mapRef.current);
      layerRef.current = L.layerGroup().addTo(mapRef.current);
      userLocLayerRef.current = L.layerGroup().addTo(mapRef.current);
    } else {
      mapRef.current.setView([HUBS[hub].lat, HUBS[hub].lon], 16);
    }

    if (layerRef.current) {
      layerRef.current.clearLayers();
      visibleBays.forEach((b, i) => {
        const isRank1 = i === 0;
        const isPartner = b.parking_type === "Owner_Authorized_Micro_Lot";
        const isVerified = b.verification_status === "Field_Verified";

        let pillClass = "sl-pill emerald";
        let pillLabel = "P ₹5 · Free";
        if (b.occupancy_state === "FULL") {
          pillClass = "sl-pill";
          pillLabel = "Full";
        } else if (b.occupancy_state === "FILLING") {
          pillClass = "sl-pill amber";
          pillLabel = "Filling";
        } else if (b.occupancy_state === "AVAILABLE") {
          pillClass = isPartner ? "sl-pill teal" : "sl-pill emerald";
          pillLabel = isPartner ? "P ₹10 Partner" : "P ₹5 · Open";
        } else if (quickMode === "EXPRESS") {
          pillClass = "sl-pill amber";
          pillLabel = "15m Express";
        } else if (isPartner) {
          pillClass = "sl-pill teal";
          pillLabel = "P ₹10 Partner";
        } else if (!isVerified && i > 2) {
          pillClass = "sl-pill slate";
          pillLabel = "? Uncertain";
        }
        if (isRank1 || b.parking_id === selectedId) {
          pillClass += " rank1";
        }

        const icon = L.divIcon({
          className: "",
          html: `<div class="${pillClass}" style="${
            b.occupancy_state === "FULL" ? "background:#DC2626;color:#fff;" : ""
          }">${pillLabel}</div>`,
          iconSize: [0, 0],
        });

        const marker = L.marker([b.entrance_latitude, b.entrance_longitude], { icon }).on(
          "click",
          () => {
            setSelectedId(b.parking_id);
            setDetailBay(b);
          }
        );
        layerRef.current?.addLayer(marker);
      });
    }
  }, [visibleBays, hub, selectedId, quickMode]);

  // Switch Street (OSM) vs Satellite (Esri World Imagery)
  useEffect(() => {
    if (!mapRef.current) return;
    if (tileLayerRef.current) {
      mapRef.current.removeLayer(tileLayerRef.current);
    }
    const url =
      mapStyle === "satellite"
        ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
    const attr =
      mapStyle === "satellite" ? "&copy; Esri World Imagery" : "&copy; OpenStreetMap";
    tileLayerRef.current = L.tileLayer(url, { maxZoom: 19, attribution: attr }).addTo(
      mapRef.current
    );
    tileLayerRef.current.bringToBack();
  }, [mapStyle]);

  // Render Nagpur Sitabuldi-Dharampeth-Sadar Study Boundary GeoJSON
  useEffect(() => {
    if (!boundaryLayerRef.current) return;
    boundaryLayerRef.current.clearLayers();
    if (!showBoundary) return;

    let cancelled = false;
    fetch("/data/nagpur_study_boundary.geojson")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((geojson) => {
        if (cancelled || !boundaryLayerRef.current) return;
        L.geoJSON(geojson, {
          style: {
            color: "#1D4ED8",
            weight: 2.5,
            dashArray: "6 5",
            fillColor: "#2563EB",
            fillOpacity: 0.05,
          },
        })
          .bindPopup("<strong>Nagpur Pilot Study Boundary</strong><br/>Sitabuldi · Dharampeth · Sadar (18.4 sq. km)")
          .addTo(boundaryLayerRef.current);
      })
      .catch(() => {
        if (cancelled || !boundaryLayerRef.current) return;
        L.polygon(FALLBACK_BOUNDARY_COORDS, {
          color: "#1D4ED8",
          weight: 2.5,
          dashArray: "6 5",
          fillColor: "#2563EB",
          fillOpacity: 0.05,
        })
          .bindPopup("<strong>Nagpur Pilot Study Boundary</strong><br/>Sitabuldi · Dharampeth · Sadar (18.4 sq. km)")
          .addTo(boundaryLayerRef.current);
      });
    return () => {
      cancelled = true;
    };
  }, [showBoundary]);

  // Highlight important civic, metro & market landmarks
  useEffect(() => {
    if (!landmarkLayerRef.current) return;
    landmarkLayerRef.current.clearLayers();
    if (!showLandmarks) return;

    LANDMARK_ANCHORS.forEach((lm) => {
      const icon = L.divIcon({
        className: "",
        html: `<div style="background:#1E293B;color:#FACC15;border:1.5px solid #FACC15;border-radius:999px;padding:2px 7px;font-size:10px;font-weight:800;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.25);">★ ${lm.name.split(" (")[0]}</div>`,
        iconSize: [0, 0],
      });
      L.marker([lm.lat, lm.lon], { icon })
        .bindPopup(`<strong>${lm.name}</strong><br/>Anchor: ${lm.kind} (${lm.zone})`)
        .addTo(landmarkLayerRef.current!);
    });
  }, [showLandmarks]);

  // Live GPS tracking (persistent marker separated from parking pins)
  useEffect(() => {
    if (!navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setUserLoc({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  useEffect(() => {
    if (!userLocLayerRef.current) return;
    userLocLayerRef.current.clearLayers();
    if (!userLoc) return;
    L.circle([userLoc.lat, userLoc.lon], {
      radius: Math.min(userLoc.accuracy || 25, 80),
      color: "#2563EB",
      weight: 1,
      fillColor: "#3B82F6",
      fillOpacity: 0.14,
    }).addTo(userLocLayerRef.current);
    L.circleMarker([userLoc.lat, userLoc.lon], {
      radius: 8,
      fillColor: "#2563EB",
      color: "#FFFFFF",
      weight: 3,
      fillOpacity: 1,
    })
      .bindPopup("Your Live Location")
      .addTo(userLocLayerRef.current);
  }, [userLoc]);

  const handleRecenter = () => {
    const centerOnHubWithNotice = (lat: number, lon: number) => {
      const km = approxKmBetween(lat, lon, HUBS[hub].lat, HUBS[hub].lon);
      mapRef.current?.setView([HUBS[hub].lat, HUBS[hub].lon], 16);
      setSearchMode("hub");
      setToastMsg(
        `Your GPS is ~${km} km outside Nagpur. Map stays on ${HUBS[hub].shortLabel} — tap Navigate for turn-by-turn directions from your city.`
      );
    };

    if (userLoc) {
      if (isInsideNagpur(userLoc.lat, userLoc.lon)) {
        mapRef.current?.setView([userLoc.lat, userLoc.lon], 16);
      } else {
        centerOnHubWithNotice(userLoc.lat, userLoc.lon);
      }
      return;
    }
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          setUserLoc({ lat: latitude, lon: longitude, accuracy });
          if (isInsideNagpur(latitude, longitude)) {
            mapRef.current?.setView([latitude, longitude], 16);
          } else {
            centerOnHubWithNotice(latitude, longitude);
          }
        },
        () => {
          mapRef.current?.setView([HUBS[hub].lat, HUBS[hub].lon], 16);
        },
        { timeout: 3500 }
      );
    } else {
      mapRef.current?.setView([HUBS[hub].lat, HUBS[hub].lon], 16);
    }
  };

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
      // keep local pin
    }
    const now = Date.now();
    const durationMs = quickMode === "EXPRESS" ? 15 * 60 * 1000 : 120 * 60 * 1000;
    const newPin: SavedSpotPin = {
      parking_id: bay.parking_id,
      parking_name: bay.parking_name,
      lat: bay.entrance_latitude,
      lon: bay.entrance_longitude,
      vehicle,
      parked_at_ms: now,
      expires_at_ms: now + durationMs,
    };
    saveParkedPin(newPin);
    setPin(newPin);
    setToastMsg(`Checked in at ${bay.parking_name}. NMC Rate Shield active.`);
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
      // clear locally
    }
    clearParkedPin();
    setPin(null);
    setToastMsg("Spot freed (-1). Thank you for helping the next driver!");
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
      // offline safe
    }
    setBays((prev) => prev.filter((x) => x.parking_id !== bay.parking_id));
    setToastMsg(`Rerouted away from ${bay.parking_name} — showing next best side-lane.`);
  };

  const renderFilterChips = () => (
    <div className="chips-scroll">
      <button
        className={vehicle === "2W" ? "chip active-blue" : "chip"}
        onClick={() => setVehicle("2W")}
      >
        <Bike size={14} /> {t.scooter2W}
      </button>
      <button
        className={vehicle === "4W" ? "chip active-blue" : "chip"}
        onClick={() => setVehicle("4W")}
      >
        <Car size={14} /> {t.car4W}
      </button>
      <button
        className={quickMode === "EXPRESS" ? "chip active-amber" : "chip"}
        onClick={() => setQuickMode(quickMode === "EXPRESS" ? "ALL" : "EXPRESS")}
      >
        <Clock size={14} /> {t.express15m}
      </button>
      <button
        className={quickMode === "PUDO" ? "chip active-amber" : "chip"}
        onClick={() => setQuickMode(quickMode === "PUDO" ? "ALL" : "PUDO")}
      >
        <Zap size={14} /> {t.pudo5m}
      </button>
    </div>
  );

  return (
    <div className="driver-layout">
      {/* Left Rail (Desktop) / Sticky Bottom Sheet (Mobile) */}
      <aside className={`driver-sidebar ${sheetExpanded ? "expanded" : ""}`}>
        <div className="driver-controls-header">
          <div className="row-between">
            <select
              aria-label="Select Hub Zone"
              value={hub}
              onChange={(e) => setHub(e.target.value)}
              style={{ flex: 1 }}
            >
              {Object.entries(HUBS).map(([id, h]) => (
                <option key={id} value={id}>
                  {h.label}
                </option>
              ))}
            </select>
          </div>
          {renderFilterChips()}
          <div className="row-between">
            <span className="muted tabular">
              <strong>{visibleBays.length}</strong> side-lanes within {maxWalkM}m
            </span>
            {demoMode && <span className="badge warn">{t.demoBadge}</span>}
          </div>
        </div>

        {/* Mobile Drag/Expand Bar */}
        <div
          className="mobile-sheet-toggle"
          onClick={() => setSheetExpanded((s) => !s)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && setSheetExpanded((s) => !s)}
        >
          <div>
            <div className="sheet-handle" />
            <span style={{ fontSize: 12, fontWeight: 800 }}>
              {pin
                ? t.activeCheckIn
                : `${visibleBays.length} Side-Lanes • ${HUBS[hub].shortLabel}`}
            </span>
          </div>
          <span className="badge blue">
            {sheetExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            {sheetExpanded ? "Map" : `All (${visibleBays.length})`}
          </span>
        </div>

        <div className="driver-cards-scroll">
          {userLoc && !isUserInNagpur && (
            <div className="card" style={{ background: "#EFF6FF", borderColor: "#3B82F6" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#1E3A8A" }}>
                Outside Nagpur (~{distToHubKm} km away) • Viewing destination parking in{" "}
                <strong>{HUBS[hub].shortLabel}</strong>. Tap <em>Navigate</em> to route from your current city.
              </div>
            </div>
          )}

          {isUserInNagpur && (
            <div className="chips-scroll" style={{ paddingBottom: 2 }}>
              <button
                className={searchMode === "hub" ? "chip active-blue" : "chip"}
                onClick={() => setSearchMode("hub")}
              >
                Near {HUBS[hub].shortLabel.split(" (")[0]}
              </button>
              <button
                className={searchMode === "gps" ? "chip active-blue" : "chip"}
                onClick={() => setSearchMode("gps")}
              >
                Near My GPS
              </button>
            </div>
          )}

          {isOffline && (
            <div className="card" style={{ background: "#FFFBEB", borderColor: "var(--status-amber)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#92400E" }}>
                <WifiOff size={15} /> {t.offlineBanner}
              </div>
            </div>
          )}

          {toastMsg && (
            <div className="card" style={{ background: "#0F172A", color: "#FFFFFF", padding: "8px 12px" }}>
              <div className="row-between">
                <span style={{ fontSize: 12, fontWeight: 600 }}>{toastMsg}</span>
                <button
                  onClick={() => setToastMsg("")}
                  style={{ background: "none", border: "none", color: "#94A3B8", cursor: "pointer", fontWeight: 700 }}
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {pin && (
            <ActiveParkedView
              pin={pin}
              nowMs={nowMs}
              nextBest={visibleBays.find((x) => x.parking_id !== pin.parking_id)}
              t={t}
              onLeaveSpot={handleLeaveSpot}
              onReroute={handleReroute}
            />
          )}

          {!pin && visibleBays.length === 0 && (
            <div className="card">
              <strong>{t.allFullTitle}</strong>
              <div className="muted">
                Nearby street bays are currently full or paused. Expand search radius or use multi-level overflow parking.
              </div>
              <button className="btn primary-blue" onClick={() => setMaxWalkM(800)}>
                {t.expandSearch}
              </button>
            </div>
          )}

          {visibleBays.map((b, idx) => {
            const isRank1 = idx === 0;
            const widthM = b.road_width_estimate_m || 7.0;
            const isCompact = widthM < 6.5;
            const isVerified = b.verification_status === "Field_Verified";
            const isPartner = b.parking_type === "Owner_Authorized_Micro_Lot";

            return (
              <div
                key={b.parking_id}
                className={`card ${isRank1 ? "rank1-card" : ""}`}
                onClick={() => setSelectedId(b.parking_id)}
              >
                <div className="row-between">
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    {isRank1 && <span className="badge warn">{t.rank1}</span>}
                    <span className="badge ok">
                      <ShieldCheck size={12} /> {b.legal_status.replace(/_/g, " ")}
                    </span>
                    <span className={isVerified ? "badge blue" : "badge stale"}>
                      {isVerified ? t.verifiedBadge : t.remoteScreenedBadge}
                    </span>
                    {isPartner && <span className="badge teal">{t.partnerBadge}</span>}
                  </div>
                  <span className="badge ok tabular">{b.suitability_score}/100</span>
                </div>

                {/* Google Maps-Style Horizontal Photo & Visual Strip */}
                <div className="survey-gallery-3" style={{ marginBottom: 4 }}>
                  <div className="survey-tile" style={{ padding: 3, overflow: "hidden" }}>
                    {b.local_streetview_front ? (
                      <img
                        src={`${API_BASE}/${b.local_streetview_front}`}
                        alt={`${b.parking_name} entrance`}
                        loading="lazy"
                        style={{ width: "100%", height: 58, objectFit: "cover", borderRadius: 6 }}
                      />
                    ) : (
                      <Navigation size={15} color="var(--brand-blue)" />
                    )}
                    <span>Entrance</span>
                  </div>
                  <div className="survey-tile" style={{ padding: 3, overflow: "hidden" }}>
                    {b.local_streetview_side ? (
                      <img
                        src={`${API_BASE}/${b.local_streetview_side}`}
                        alt={`${b.parking_name} side view`}
                        loading="lazy"
                        style={{ width: "100%", height: 58, objectFit: "cover", borderRadius: 6 }}
                      />
                    ) : (
                      <Ruler size={15} color="var(--status-emerald)" />
                    )}
                    <span>~{widthM}m Lane</span>
                  </div>
                  <div className="survey-tile" style={{ justifyContent: "center", padding: 4 }}>
                    <Moon size={15} color="#D97706" />
                    <span>{b.lighting_proxy ? "Lit Street" : "Day/Evening"}</span>
                  </div>
                </div>

                <div>
                  <div style={{ fontWeight: 800, fontSize: 15, color: "var(--ink-primary)" }}>
                    {b.parking_name}
                  </div>
                  <div className="muted tabular">
                    {isUserInNagpur && searchMode === "gps"
                      ? "Walk from you:"
                      : `Walk to ${HUBS[hub].shortLabel.split(" (")[0]}:`}{" "}
                    <strong>{b.walking_distance_m}m</strong> (~{b.walk_back_minutes} min) •{" "}
                    {isCompact ? "Compact 4W / 2W" : "All 4W / SUV OK"}
                    {b.nearby_pois ? ` • Near ${b.nearby_pois}` : ""}
                  </div>
                </div>

                {vehicle === "4W" && isCompact && (
                  <div className="badge warn" style={{ alignSelf: "flex-start" }}>
                    <AlertTriangle size={12} /> Compact 4W / Hatchback Only (No SUV)
                  </div>
                )}

                <div className="tariff-strip tabular">
                  <span>₹5 / 2 hrs</span>
                  <span>•</span>
                  <span>₹10 Daily Cap</span>
                  <span>•</span>
                  <span>₹100/mo Pass</span>
                </div>

                <div className="actions-grid-2">
                  <a
                    className="btn primary-blue"
                    href={`https://www.google.com/maps/dir/?api=1&destination=${b.entrance_latitude},${b.entrance_longitude}&travelmode=driving`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Navigation size={15} /> {t.navigateEntrance}
                  </a>
                  <button
                    className="btn primary-emerald"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleParkHere(b);
                    }}
                  >
                    <CheckCircle2 size={15} /> {t.parkHere}
                  </button>
                </div>

                <div className="actions-grid-2">
                  <button
                    className="btn sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDetailBay(b);
                    }}
                  >
                    <Info size={14} /> {t.details}
                  </button>
                  <a
                    className="btn sm"
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `SideLane Nagpur: Legal parking at ${b.parking_name} (${b.walking_distance_m}m walk). Entrance: https://www.google.com/maps/dir/?api=1&destination=${b.entrance_latitude},${b.entrance_longitude}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Share2 size={14} /> Share
                  </a>
                </div>
                <button
                  className="btn sm warn-outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleReroute(b);
                  }}
                >
                  {t.fullReroute}
                </button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Map Canvas */}
      <section className="driver-map-stage">
        {/* Mobile Floating Hub + Filter Chips */}
        <div className="mobile-only-controls">
          <select
            aria-label="Select Hub Zone"
            className="mobile-hub-select"
            value={hub}
            onChange={(e) => setHub(e.target.value)}
          >
            {Object.entries(HUBS).map(([id, h]) => (
              <option key={id} value={id}>
                {h.shortLabel}
              </option>
            ))}
          </select>
          {renderFilterChips()}
        </div>

        {/* Map Layer & Overlay Controls (Street/Satellite, Boundary, Landmarks, Live GPS) */}
        <div
          style={{
            position: "absolute",
            right: 12,
            bottom: 72,
            zIndex: 950,
            display: "flex",
            flexDirection: "column",
            gap: 6,
            alignItems: "flex-end",
          }}
        >
          <button
            className="btn sm"
            onClick={() => setMapStyle((s) => (s === "street" ? "satellite" : "street"))}
            aria-label="Toggle Street or Satellite view"
            style={{ boxShadow: "var(--shadow-float)" }}
          >
            {mapStyle === "street" ? <Layers size={14} /> : <MapIcon size={14} />}
            <span>{mapStyle === "street" ? "Satellite" : "Street"}</span>
          </button>
          <button
            className={showLandmarks ? "btn sm primary-blue" : "btn sm"}
            onClick={() => setShowLandmarks((v) => !v)}
            style={{ boxShadow: "var(--shadow-float)", fontSize: 11 }}
          >
            ★ Landmarks
          </button>
          <button
            className={showBoundary ? "btn sm primary-blue" : "btn sm"}
            onClick={() => setShowBoundary((v) => !v)}
            style={{ boxShadow: "var(--shadow-float)", fontSize: 11 }}
          >
            Nagpur Zone
          </button>
        </div>

        <button
          className="btn sm map-recenter-btn"
          onClick={handleRecenter}
          aria-label="Re-center on live location"
          title="Re-center on live location"
        >
          <LocateFixed size={16} />
        </button>

        <div id="driver-leaflet-map" className="leaflet-host" />
      </section>

      {detailBay && (
        <LaneDetailModal
          bay={detailBay}
          vehicle={vehicle}
          t={t}
          onClose={() => setDetailBay(null)}
          onParkHere={handleParkHere}
        />
      )}
    </div>
  );
}
