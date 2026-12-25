import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet-rotate";
import {
  AlertTriangle,
  ArrowLeft,
  Bike,
  Camera,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Layers,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Moon,
  Navigation,
  Ruler,
  Share2,
  ShieldCheck,
  Truck,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import ActiveParkedView from "../components/ActiveParkedView";
import LaneDetailModal, { LaneDetailsBody } from "../components/LaneDetailModal";
import StreetViewPhoto, { preloadStreetViewPaths } from "../components/StreetViewPhoto";
import {
  fetchNearbyParking,
  postComplaint,
  postDriverEvent,
  postNavIntent,
  postSpotStillOccupied,
  type ParkingCandidate,
} from "../lib/api";
import {
  cleanNearbyLandmarks,
  translateLegalStatus,
  type TranslationSet,
} from "../lib/i18n";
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

type SheetSnap = "minimized" | "peek" | "expanded";

const HUB_COORDS: Record<string, { lat: number; lon: number }> = {
  "ZONE-SIT": { lat: 21.1436, lon: 79.0835 },
  "ZONE-DHA": { lat: 21.1408, lon: 79.063 },
  "ZONE-SAD": { lat: 21.1586, lon: 79.0808 },
};

const OVERFLOW_LOTS: Record<
  string,
  { id: string; name: string; meta: string; lat: number; lon: number }
> = {
  "ZONE-SIT": {
    id: "NGP-SIT-001",
    name: "NSSCDCL Sitabuldi Automated Multi-Level Parking",
    meta: "240 2W • 22 4W • NMC Table 55 (₹5 / 2 hrs)",
    lat: 21.1446,
    lon: 79.0828,
  },
  "ZONE-DHA": {
    id: "NGP-DHA-001",
    name: "Shankar Nagar / WHC Off-Street Feeder Lot",
    meta: "2W + 4W Overflow • Lit Compound",
    lat: 21.1362,
    lon: 79.0622,
  },
  "ZONE-SAD": {
    id: "NGP-SAD-001",
    name: "Kasturchand Park / Zero Mile Feeder Lot",
    meta: "2W + 4W Overflow • Metro Link",
    lat: 21.1525,
    lon: 79.0812,
  },
};

const DESTINATION_ANCHORS: Array<{ id: string; label: string; zoneId: string; lat: number; lon: number }> = [
  { id: "ANCHOR-VAR", label: "Variety Chowk (Sitabuldi)", zoneId: "ZONE-SIT", lat: 21.1422, lon: 79.0825 },
  { id: "ANCHOR-JHA", label: "Jhansi Rani Square Metro", zoneId: "ZONE-SIT", lat: 21.1444, lon: 79.0797 },
  { id: "ANCHOR-ZER", label: "Zero Mile Freedom Park Metro", zoneId: "ZONE-SIT", lat: 21.1496, lon: 79.0805 },
  { id: "ANCHOR-ETE", label: "Eternity Mall / Sitabuldi Main", zoneId: "ZONE-SIT", lat: 21.1428, lon: 79.0848 },
  { id: "ANCHOR-WHC", label: "West High Court Rd (Dharampeth)", zoneId: "ZONE-DHA", lat: 21.1408, lon: 79.063 },
  { id: "ANCHOR-SHA", label: "Shankar Nagar Square", zoneId: "ZONE-DHA", lat: 21.1355, lon: 79.0615 },
  { id: "ANCHOR-LIB", label: "Mount Rd / Liberty Chowk (Sadar)", zoneId: "ZONE-SAD", lat: 21.1586, lon: 79.0808 },
];

function getDestinationMeta(destKey: string, t: TranslationSet, short = false) {
  const anchor = DESTINATION_ANCHORS.find((a) => a.id === destKey);
  if (anchor) {
    return { zoneId: anchor.zoneId, lat: anchor.lat, lon: anchor.lon, label: anchor.label };
  }
  const zoneId = HUB_COORDS[destKey] ? destKey : "ZONE-SIT";
  const coords = HUB_COORDS[zoneId];
  return { zoneId, lat: coords.lat, lon: coords.lon, label: getHubLabel(zoneId, t, short) };
}

function getHubLabel(id: string, t: TranslationSet, short = false): string {
  if (id === "ZONE-DHA") return short ? t.zoneDhaShort : t.zoneDhaLabel;
  if (id === "ZONE-SAD") return short ? t.zoneSadShort : t.zoneSadLabel;
  return short ? t.zoneSitShort : t.zoneSitLabel;
}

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
  // Covers Sitabuldi, Dharampeth, Sadar, and south Metro corridor up to Khapri/MIHAN
  return lat >= 20.88 && lat <= 21.25 && lon >= 78.95 && lon <= 79.2;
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

function isMobileViewport(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(max-width: 900px)").matches;
}

interface Props {
  t: TranslationSet;
}

export default function DriverMapPage({ t }: Props) {
  const params = new URLSearchParams(window.location.search);
  const initialHub = HUB_COORDS[params.get("hub") || ""] ? (params.get("hub") as string) : "ZONE-SIT";
  const initialVeh = params.get("vehicle") === "4W" ? "4W" : "2W";
  const pendingBayRef = useRef<string | null>((params.get("bay") || "").trim() || null);

  const [hub, setHub] = useState<string>(initialHub);
  const [destKey, setDestKey] = useState<string>(initialHub);
  const [vehicle, setVehicle] = useState<"2W" | "4W">(initialVeh);
  const [quickMode, setQuickMode] = useState<"ALL" | "EXPRESS" | "PUDO" | "LOADING">("ALL");
  const [timePreset, setTimePreset] = useState<"now" | "morning" | "day" | "evening">("now");
  const [maxWalkM, setMaxWalkM] = useState<number>(650);
  const [bays, setBays] = useState<ParkingCandidate[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [focusedBayId, setFocusedBayId] = useState<string | null>(null);
  const [detailBay, setDetailBay] = useState<ParkingCandidate | null>(null);
  const [demoMode, setDemoMode] = useState<boolean>(true);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string>("");
  const [pin, setPin] = useState<SavedSpotPin | null>(loadParkedPin());
  const [geofenceDismissed, setGeofenceDismissed] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>(() => (loadParkedPin() ? "peek" : "minimized"));
  const [dragTranslateY, setDragTranslateY] = useState<number | null>(null);
  const [mapStyle, setMapStyle] = useState<"street" | "satellite">("street");
  const [layersOpen, setLayersOpen] = useState<boolean>(false);
  const [showBoundary, setShowBoundary] = useState<boolean>(true);
  const [showLandmarks, setShowLandmarks] = useState<boolean>(true);
  const [userLoc, setUserLoc] = useState<{ lat: number; lon: number; accuracy: number; heading?: number | null } | null>(null);
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [mapBearing, setMapBearing] = useState<number>(0);
  const [rotateUnlocked, setRotateUnlocked] = useState<boolean>(false);
  const [customParkMin, setCustomParkMin] = useState<number>(120);
  const [pendingNavBay, setPendingNavBay] = useState<{ parking_id: string; parking_name: string } | null>(() => {
    try {
      const raw = localStorage.getItem("sidelane_pending_nav_bay");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [searchMode, setSearchMode] = useState<"hub" | "gps">("hub");

  const destMeta = useMemo(() => getDestinationMeta(destKey, t, false), [destKey, t]);
  const isUserInNagpur = userLoc ? isInsideNagpur(userLoc.lat, userLoc.lon) : false;
  const distToHubKm = userLoc
    ? approxKmBetween(userLoc.lat, userLoc.lon, destMeta.lat, destMeta.lon)
    : null;

  const handleSelectDestination = (nextKey: string) => {
    setDestKey(nextKey);
    const meta = getDestinationMeta(nextKey, t, false);
    setHub(meta.zoneId);
    setSearchMode("hub");
    setFocusedBayId(null);
  };

  const cycleWalkRadius = () => {
    setMaxWalkM((cur) => (cur === 250 ? 650 : cur === 650 ? 1000 : 250));
  };

  const hourIstForPreset = (preset: "now" | "morning" | "day" | "evening"): number | undefined => {
    if (preset === "morning") return 8.5;
    if (preset === "day") return 14.0;
    if (preset === "evening") return 19.5;
    return undefined;
  };

  const cycleTimePreset = () => {
    setTimePreset((cur) =>
      cur === "now" ? "morning" : cur === "morning" ? "day" : cur === "day" ? "evening" : "now"
    );
  };

  const timePresetLabel =
    timePreset === "morning"
      ? t.timeMorning
      : timePreset === "day"
      ? t.timeDay
      : timePreset === "evening"
      ? t.timeEvening
      : t.timeNow;

  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const boundaryLayerRef = useRef<L.LayerGroup | null>(null);
  const searchRingLayerRef = useRef<L.LayerGroup | null>(null);
  const landmarkLayerRef = useRef<L.LayerGroup | null>(null);
  const userLocLayerRef = useRef<L.LayerGroup | null>(null);
  const sheetRef = useRef<HTMLElement | null>(null);
  const dragStartY = useRef<number | null>(null);
  const dragStartOffsetY = useRef<number>(0);
  const baysCacheRef = useRef<Record<string, ParkingCandidate[]>>({});

  const cacheKey = (h: string, v: "2W" | "4W", w: number, sm: "hub" | "gps", tp: string, qm: string) =>
    `${h}:${v}:${w}:${sm}:${tp}:${qm}`;

  const loadBays = async (walkRadius = maxWalkM, prefetchOther = true) => {
    const useUserCoords = isUserInNagpur && searchMode === "gps" && userLoc !== null;
    const targetLat = useUserCoords ? userLoc!.lat : destMeta.lat;
    const targetLon = useUserCoords ? userLoc!.lon : destMeta.lon;
    const hourIst = hourIstForPreset(timePreset);
    const apiCurbMode = quickMode === "LOADING" ? "LOADING_BAY" : undefined;
    const key = cacheKey(destKey, vehicle, walkRadius, useUserCoords ? "gps" : "hub", timePreset, quickMode);
    const cachedHit = baysCacheRef.current[key];
    if (cachedHit) {
      setBays(cachedHit);
      preloadStreetViewPaths(
        cachedHit.slice(0, 10).flatMap((b) => [b.local_streetview_front, b.local_streetview_side])
      );
      if (cachedHit.length && !cachedHit.some((x) => x.parking_id === selectedId)) {
        setSelectedId(cachedHit[0].parking_id);
      }
    } else if (vehicle === "4W" && quickMode !== "LOADING" && bays.length > 0) {
      // Instant 0ms optimistic narrowing while backend fetch completes
      const optimistic4W = bays.filter((b) =>
        b.allowed_vehicle_types?.some((vt) => vt.includes("4W"))
      );
      if (optimistic4W.length) setBays(optimistic4W);
    }

    try {
      const data = await fetchNearbyParking(targetLat, targetLon, vehicle, walkRadius, {
        hourIst,
        curbMode: apiCurbMode,
      });
      baysCacheRef.current[key] = data.results;
      setBays(data.results);
      preloadStreetViewPaths(
        data.results.slice(0, 12).flatMap((b) => [b.local_streetview_front, b.local_streetview_side])
      );
      setDemoMode(data.demo_mode);
      setIsOffline(false);
      cacheBays(data.results);
      if (pendingBayRef.current && data.results.length) {
        const hit = data.results.find(
          (x) => x.parking_id.toUpperCase() === pendingBayRef.current!.toUpperCase()
        );
        pendingBayRef.current = null;
        if (hit) {
          setSelectedId(hit.parking_id);
          setFocusedBayId(hit.parking_id);
          if (isMobileViewport()) setSheetSnap("peek");
        }
      } else if (data.results.length && !data.results.some((x) => x.parking_id === selectedId)) {
        setSelectedId(data.results[0].parking_id);
      }
      if (prefetchOther && !apiCurbMode) {
        const altVeh: "2W" | "4W" = vehicle === "2W" ? "4W" : "2W";
        const altKey = cacheKey(destKey, altVeh, walkRadius, useUserCoords ? "gps" : "hub", timePreset, quickMode);
        if (!baysCacheRef.current[altKey]) {
          fetchNearbyParking(targetLat, targetLon, altVeh, walkRadius, { hourIst })
            .then((alt) => {
              baysCacheRef.current[altKey] = alt.results;
            })
            .catch(() => {});
        }
      }
    } catch {
      const cached = loadCachedBays();
      setBays(cached);
      setIsOffline(true);
    }
  };

  const loadBaysRef = useRef(loadBays);
  loadBaysRef.current = loadBays;
  const maxWalkMRef = useRef(maxWalkM);
  maxWalkMRef.current = maxWalkM;

  useEffect(() => {
    loadBays(maxWalkM, true);
  }, [destKey, vehicle, maxWalkM, searchMode, isUserInNagpur, timePreset, quickMode]);

  const playChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {
      // ignore audio context block
    }
  };

  useEffect(() => {
    const stopStream = connectZoneOccupancyStream(
      hub,
      (payload) => {
        const msg = payload as { event?: string; parking_id?: string; bay_code?: string; grace_minutes?: number } | null;
        if (!msg?.event || msg.event === "connected" || msg.event === "ack") return;
        if (msg.event === "gate_block_alert") {
          playChime();
          setToastMsg(`🚨 Gate-Block Alert (${msg.bay_code || msg.parking_id}): Please move vehicle within ${msg.grace_minutes || 5} min`);
        }
        baysCacheRef.current = {};
        loadBaysRef.current(maxWalkMRef.current, false);
      },
      () => loadBaysRef.current(maxWalkMRef.current, false)
    );
    return stopStream;
  }, [hub]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const visibleBays = useMemo(() => {
    let list = bays;
    if (quickMode === "EXPRESS") {
      const filtered = bays.filter(
        (b) =>
          b.active_curb_mode === "EXPRESS_15M" ||
          b.curb_use_mode === "EXPRESS_15M" ||
          b.walking_distance_m <= 250
      );
      list = filtered.length ? filtered : bays.slice(0, 4);
    } else if (quickMode === "PUDO") {
      const filtered = bays.filter(
        (b) =>
          b.active_curb_mode === "PUDO_DROP_OFF" ||
          b.curb_use_mode === "PUDO_DROP_OFF" ||
          b.walking_distance_m <= 160
      );
      list = filtered.length ? filtered : bays.slice(0, 3);
    } else if (quickMode === "LOADING") {
      const activeLoading = bays.filter((b) => b.active_curb_mode === "LOADING_BAY");
      list = activeLoading.length ? activeLoading : bays;
    }
    return list;
  }, [bays, quickMode]);

  const focusedBay = useMemo(
    () => (focusedBayId ? visibleBays.find((b) => b.parking_id === focusedBayId) ?? null : null),
    [focusedBayId, visibleBays]
  );

  const focusBay = (b: ParkingCandidate) => {
    setSelectedId(b.parking_id);
    setFocusedBayId(b.parking_id);
    mapRef.current?.panTo([b.entrance_latitude, b.entrance_longitude], { animate: true });
    if (isMobileViewport()) {
      setSheetSnap("peek");
    }
  };

  const clearFocusedBay = (nextMobileSnap: SheetSnap = "minimized") => {
    setFocusedBayId(null);
    if (isMobileViewport()) {
      setSheetSnap(nextMobileSnap);
    }
  };

  // Move tapped/selected pin card first in browse list
  const orderedBays = useMemo(() => {
    const base = pin ? visibleBays.filter((b) => b.parking_id !== pin.parking_id) : visibleBays;
    if (!selectedId) return base;
    const selected = base.find((b) => b.parking_id === selectedId);
    if (!selected) return base;
    return [selected, ...base.filter((b) => b.parking_id !== selectedId)];
  }, [visibleBays, selectedId, pin]);

  const displayedBays = orderedBays;

  useEffect(() => {
    if (!mapRef.current) {
      const map = L.map("driver-leaflet-map", {
        zoomControl: true,
        rotate: true,
        touchRotate: false,
        rotateControl: false,
      } as L.MapOptions & { rotate?: boolean; touchRotate?: boolean; rotateControl?: boolean }).setView(
        [destMeta.lat, destMeta.lon],
        16
      );
      map.on("rotate", () => {
        const m = map as L.Map & { getBearing?: () => number };
        if (m.getBearing) setMapBearing(m.getBearing());
      });
      mapRef.current = map;
      tileLayerRef.current = L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          maxZoom: 19,
          attribution: "&copy; OpenStreetMap",
        }
      ).addTo(map);
      boundaryLayerRef.current = L.layerGroup().addTo(map);
      searchRingLayerRef.current = L.layerGroup().addTo(map);
      landmarkLayerRef.current = L.layerGroup().addTo(map);
      layerRef.current = L.layerGroup().addTo(map);
      userLocLayerRef.current = L.layerGroup().addTo(map);

      // Tapping or dragging the map collapses the sheet & layers drawer back to map browse
      const collapseToMap = () => {
        setLayersOpen(false);
        setFocusedBayId(null);
        setSheetSnap((cur) => (cur === "minimized" ? cur : "minimized"));
      };
      map.on("click", collapseToMap);
      map.on("dragstart", collapseToMap);

      window.setTimeout(() => map.invalidateSize(), 120);
    } else {
      mapRef.current.setView([destMeta.lat, destMeta.lon], maxWalkM >= 950 ? 15 : 16);
    }
  }, [destKey, maxWalkM]);

  // Draw explicit dashed "Parking Search Area" ring around active destination / search center
  useEffect(() => {
    if (!searchRingLayerRef.current) return;
    searchRingLayerRef.current.clearLayers();
    const useUserCoords = isUserInNagpur && searchMode === "gps" && userLoc !== null;
    const centerLat = useUserCoords ? userLoc!.lat : destMeta.lat;
    const centerLon = useUserCoords ? userLoc!.lon : destMeta.lon;

    L.circle([centerLat, centerLon], {
      radius: maxWalkM / 1.3,
      interactive: false,
      color: "#2563EB",
      weight: 2,
      dashArray: "6 6",
      fillColor: "#3B82F6",
      fillOpacity: 0.06,
    }).addTo(searchRingLayerRef.current);

    L.circleMarker([centerLat, centerLon], {
      radius: 7,
      interactive: false,
      fillColor: "#EF4444",
      color: "#FFFFFF",
      weight: 2.5,
      fillOpacity: 1,
    }).addTo(searchRingLayerRef.current);
  }, [destKey, maxWalkM, searchMode, isUserInNagpur, userLoc]);

  useEffect(() => {
    if (!layerRef.current) return;
    layerRef.current.clearLayers();
    visibleBays.forEach((b, i) => {
      const isRank1 = i === 0;
      const isPartner = b.parking_type === "Owner_Authorized_Micro_Lot";
      const isVerified = b.verification_status === "Field_Verified";

      let pillClass = "sl-pill emerald";
      let pillLabel = t.pillFree;
      const vehTag =
        b.vehicle_fit === "2W_ONLY"
          ? "2W "
          : b.vehicle_fit === "ALL_4W_SUV"
          ? "4W+ "
          : "";
      if (b.occupancy_state === "FULL") {
        pillClass = "sl-pill";
        pillLabel = t.pillFull;
      } else if (b.occupancy_state === "FILLING") {
        pillClass = "sl-pill amber";
        pillLabel = t.pillFilling;
      } else if (b.occupancy_state === "AVAILABLE") {
        pillClass = isPartner ? "sl-pill teal" : "sl-pill emerald";
        pillLabel = isPartner ? t.pillPartner : `${vehTag}${t.pillFree}`;
      } else if (quickMode === "EXPRESS") {
        pillClass = "sl-pill amber";
        pillLabel = t.pillExpress;
      } else if (isPartner) {
        pillClass = "sl-pill teal";
        pillLabel = t.pillPartner;
      } else if (!isVerified && i > 2) {
        pillClass = "sl-pill slate";
        pillLabel = `${vehTag}${t.pillUncertain}`;
      } else {
        pillLabel = `${vehTag}${t.pillFree}`;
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
        () => focusBay(b)
      );
      layerRef.current?.addLayer(marker);
    });
  }, [visibleBays, selectedId, quickMode, t]);

  // Switch Street (Muted OSM) vs Satellite (Esri World Imagery)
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
          interactive: false,
          style: {
            color: "#1D4ED8",
            weight: 2.5,
            dashArray: "6 5",
            fillColor: "#2563EB",
            fillOpacity: 0.05,
          },
        }).addTo(boundaryLayerRef.current);
      })
      .catch(() => {
        if (cancelled || !boundaryLayerRef.current) return;
        L.polygon(FALLBACK_BOUNDARY_COORDS, {
          interactive: false,
          color: "#1D4ED8",
          weight: 2.5,
          dashArray: "6 5",
          fillColor: "#2563EB",
          fillOpacity: 0.05,
        }).addTo(boundaryLayerRef.current);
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

  // Live GPS tracking (persistent blue marker + accuracy halo + heading cone)
  useEffect(() => {
    if (!navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setUserLoc((prev) => {
          // Prefer more accurate fixes; avoid jumping to a much coarser cell-tower fix
          if (prev && pos.coords.accuracy > prev.accuracy * 2.5 && pos.coords.accuracy > 120) {
            return prev;
          }
          return {
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            heading: pos.coords.heading,
          };
        });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 8000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  useEffect(() => {
    const onOrientation = (e: DeviceOrientationEvent) => {
      const webkitHeading = (e as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading;
      if (typeof webkitHeading === "number" && !Number.isNaN(webkitHeading)) {
        setDeviceHeading(webkitHeading);
      } else if (typeof e.alpha === "number" && !Number.isNaN(e.alpha)) {
        setDeviceHeading((360 - e.alpha) % 360);
      }
    };
    window.addEventListener("deviceorientation", onOrientation, true);
    return () => window.removeEventListener("deviceorientation", onOrientation, true);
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

    const activeHeading =
      typeof userLoc.heading === "number" && !Number.isNaN(userLoc.heading)
        ? userLoc.heading
        : deviceHeading;
    if (activeHeading !== null) {
      const coneIcon = L.divIcon({
        className: "",
        iconSize: [64, 64],
        iconAnchor: [32, 32],
        html: `<div style="width:64px;height:64px;transform:rotate(${Math.round(activeHeading)}deg);pointer-events:none;display:flex;align-items:flex-start;justify-content:center;">
          <div style="width:0;height:0;border-left:16px solid transparent;border-right:16px solid transparent;border-top:28px solid rgba(37,99,235,0.28);margin-top:4px;"></div>
        </div>`,
      });
      L.marker([userLoc.lat, userLoc.lon], { icon: coneIcon, interactive: false }).addTo(
        userLocLayerRef.current
      );
    }

    L.circleMarker([userLoc.lat, userLoc.lon], {
      radius: 8,
      fillColor: "#2563EB",
      color: "#FFFFFF",
      weight: 3,
      fillOpacity: 1,
    })
      .bindPopup(t.gpsLivePopup)
      .addTo(userLocLayerRef.current);
  }, [userLoc, deviceHeading, t.gpsLivePopup]);

  const handleRecenter = () => {
    const centerOnHubWithNotice = (lat: number, lon: number) => {
      const km = approxKmBetween(lat, lon, HUB_COORDS[hub].lat, HUB_COORDS[hub].lon);
      mapRef.current?.setView([HUB_COORDS[hub].lat, HUB_COORDS[hub].lon], 16);
      setSearchMode("hub");
      setToastMsg(
        t.outsideNagpurToast
          .replace("{km}", String(km))
          .replace("{zone}", getHubLabel(hub, t, true))
      );
      if (isMobileViewport() && sheetSnap === "minimized") {
        setSheetSnap("peek");
      }
    };

    const centerOnNagpurGps = (lat: number, lon: number) => {
      setSearchMode("gps");
      mapRef.current?.setView([lat, lon], 16);
      setToastMsg("Centered on your live Nagpur GPS");
    };

    const fallbackToHub = (err?: GeolocationPositionError) => {
      setSearchMode("hub");
      mapRef.current?.setView([HUB_COORDS[hub].lat, HUB_COORDS[hub].lon], 16);
      const reason =
        err?.code === 1
          ? "Browser location permission denied"
          : err?.code === 2
          ? "OS/Windows Location service is OFF or unavailable"
          : err?.code === 3
          ? "GPS signal timed out"
          : "Live GPS unavailable";
      setToastMsg(`${reason} — centered on ${getHubLabel(hub, t, true)}`);
    };

    const handlePos = (pos: GeolocationPosition) => {
      const { latitude, longitude, accuracy } = pos.coords;
      setUserLoc({ lat: latitude, lon: longitude, accuracy });
      if (isInsideNagpur(latitude, longitude)) {
        centerOnNagpurGps(latitude, longitude);
      } else {
        centerOnHubWithNotice(latitude, longitude);
      }
    };

    if (userLoc) {
      if (isInsideNagpur(userLoc.lat, userLoc.lon)) {
        centerOnNagpurGps(userLoc.lat, userLoc.lon);
      } else {
        centerOnHubWithNotice(userLoc.lat, userLoc.lon);
      }
      return;
    }
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        handlePos,
        (err) => {
          if (err.code === 1) {
            fallbackToHub(err);
            return;
          }
          // Retry with network/Wi-Fi accuracy on laptops without GPS hardware
          navigator.geolocation.getCurrentPosition(
            handlePos,
            (err2) => fallbackToHub(err2),
            { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
          );
        },
        { enableHighAccuracy: true, timeout: 4000, maximumAge: 10000 }
      );
    } else {
      fallbackToHub();
    }
  };

  const handleParkHere = async (bay: ParkingCandidate, overrideMinutes?: number) => {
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
    try {
      localStorage.removeItem("sidelane_pending_nav_bay");
    } catch {}
    setPendingNavBay(null);
    const now = Date.now();
    const isExpress =
      quickMode === "EXPRESS" ||
      bay.active_curb_mode === "EXPRESS_15M";
    const defaultMin = isExpress ? 15 : 120;
    const durationMin = Math.max(15, Math.min(240, overrideMinutes ?? defaultMin));
    const durationMs = durationMin * 60 * 1000;
    const newPin: SavedSpotPin = {
      parking_id: bay.parking_id,
      parking_name: bay.parking_name,
      lat: bay.entrance_latitude,
      lon: bay.entrance_longitude,
      vehicle,
      parked_at_ms: now,
      expires_at_ms: now + durationMs,
      duration_min: durationMin,
      curb_mode: bay.active_curb_mode || bay.curb_use_mode || "PARKING",
    };
    saveParkedPin(newPin);
    setPin(newPin);
    setGeofenceDismissed(false);
    setFocusedBayId(null);
    if (isMobileViewport()) setSheetSnap("expanded");
    setToastMsg(t.checkedInToast.replace("{name}", bay.parking_name));
  };

  const handleLeaveSpot = async () => {
    if (!pin) return;
    const parkedMin = Math.max(1, Math.round((Date.now() - pin.parked_at_ms) / 60000));
    const leftName = pin.parking_name;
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
    if (isMobileViewport()) setSheetSnap("minimized");
    setToastMsg(
      t.tripSavedBanner.replace("{min}", String(parkedMin)).replace("{name}", leftName)
    );
  };

  const handleReroute = async (bay: ParkingCandidate) => {
    try {
      await postSpotStillOccupied({
        parking_id: bay.parking_id,
        session_token: getOrCreateSessionToken(),
      });
      await postComplaint({
        parking_id: bay.parking_id,
        category: "Blocked_Encroached",
        reporter_role: "driver",
        session_token: getOrCreateSessionToken(),
        note: "Reported Spot Still Occupied / Blocked from Driver Reroute",
      });
    } catch {
      // offline safe
    }
    setBays((prev) => prev.filter((x) => x.parking_id !== bay.parking_id));
    setToastMsg(t.reroutedToast.replace("{name}", bay.parking_name));
  };

  const handleExtendOnce = () => {
    if (!pin || pin.extended_once) return;
    const nextMin = Math.min(240, (pin.duration_min || 120) + 30);
    const updated: SavedSpotPin = {
      ...pin,
      duration_min: nextMin,
      expires_at_ms: pin.expires_at_ms + 30 * 60 * 1000,
      extended_once: true,
    };
    saveParkedPin(updated);
    setPin(updated);
    setToastMsg("Extended stay by +30m (one-time Express Extend)");
  };

  const handleGateFreeze = () => {
    if (!pin) return;
    const updated: SavedSpotPin = {
      ...pin,
      gate_frozen: true,
      expires_at_ms: pin.expires_at_ms + 5 * 60 * 1000,
    };
    saveParkedPin(updated);
    setPin(updated);
  };

  // Drag-to-snap mechanics for the mobile bottom sheet header
  const getSnapTranslatePx = (snap: SheetSnap): number => {
    const h = sheetRef.current?.offsetHeight || Math.round(window.innerHeight * 0.82);
    if (snap === "expanded") return 0;
    if (snap === "peek") return Math.max(0, Math.round(window.innerHeight * 0.34));
    return Math.max(0, Math.round(h - 76));
  };

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMobileViewport()) return;
    if ((e.target as HTMLElement).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartY.current = e.clientY;
    dragStartOffsetY.current = getSnapTranslatePx(sheetSnap);
    setDragTranslateY(dragStartOffsetY.current);
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null) return;
    const h = sheetRef.current?.offsetHeight || Math.round(window.innerHeight * 0.82);
    const maxOffset = Math.max(0, h - 76);
    const nextY = Math.min(maxOffset, Math.max(0, dragStartOffsetY.current + (e.clientY - dragStartY.current)));
    setDragTranslateY(nextY);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null) return;
    const dy = e.clientY - dragStartY.current;
    const finalY = dragTranslateY ?? dragStartOffsetY.current;
    const h = sheetRef.current?.offsetHeight || Math.round(window.innerHeight * 0.82);
    const peekY = Math.max(0, Math.round(window.innerHeight * 0.34));
    const minY = Math.max(0, Math.round(h - 76));

    let target: SheetSnap = sheetSnap;
    if (dy > 44) {
      target = sheetSnap === "expanded" && finalY < minY - 40 ? "peek" : "minimized";
    } else if (dy < -44) {
      target = sheetSnap === "minimized" && finalY > peekY * 0.45 ? "peek" : "expanded";
    } else {
      const dists: Array<[SheetSnap, number]> = [
        ["expanded", Math.abs(finalY)],
        ["peek", Math.abs(finalY - peekY)],
        ["minimized", Math.abs(finalY - minY)],
      ];
      dists.sort((a, b) => a[1] - b[1]);
      target = dists[0][0];
    }

    dragStartY.current = null;
    setDragTranslateY(null);
    if (target === "minimized") {
      setFocusedBayId(null);
    }
    setSheetSnap(target);
  };

  const renderFilterChips = (includeLayersToggle = false) => (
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
      <button
        className={quickMode === "LOADING" ? "chip active-amber" : "chip"}
        onClick={() => setQuickMode(quickMode === "LOADING" ? "ALL" : "LOADING")}
      >
        <Truck size={14} /> {t.loadingBayBtn}
      </button>
      {includeLayersToggle && (
        <button
          className={layersOpen ? "chip active-blue" : "chip"}
          onClick={() => setLayersOpen((o) => !o)}
          aria-expanded={layersOpen}
        >
          <Layers size={14} /> {t.layersBtn}
        </button>
      )}
    </div>
  );

  const hubShortName = getHubLabel(hub, t, true);
  const hubCityOnly = hubShortName.split(" (")[0];
  const topBay = orderedBays[0];

  return (
    <div className="driver-layout">
      {/* Left Rail (Desktop) / 3-State Draggable Bottom Sheet (Mobile) */}
      <aside
        ref={sheetRef}
        className={`driver-sidebar snap-${sheetSnap}`}
        style={
          dragTranslateY !== null
            ? { transform: `translateY(${dragTranslateY}px)`, transition: "none" }
            : undefined
        }
      >
        <div className="driver-controls-header">
          <div className="row-between">
            <select
              aria-label="Select Hub Zone"
              value={destKey}
              onChange={(e) => handleSelectDestination(e.target.value)}
              style={{ flex: 1 }}
            >
              <optgroup label={t.anchorGroupHubs}>
                {Object.keys(HUB_COORDS).map((id) => (
                  <option key={id} value={id}>
                    {getHubLabel(id, t, false)}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t.anchorGroupLandmarks}>
                {DESTINATION_ANCHORS.map((a) => (
                  <option key={a.id} value={a.id}>
                    ★ {a.label}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
          <div className="location-meta-strip">
            <button
              type="button"
              className="loc-pill area"
              onClick={cycleWalkRadius}
              title="Tap to adjust walk radius (250m / 650m / 1000m)"
              style={{ cursor: "pointer" }}
            >
              {t.searchAreaLabel}: {maxWalkM}m ▾
            </button>
            <div style={{ display: "inline-flex", gap: 4 }}>
              {[
                [250, t.radiusQuickShort],
                [650, t.radiusStdShort],
                [1000, t.radiusPeakShort],
              ].map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setMaxWalkM(Number(val))}
                  className={maxWalkM === Number(val) ? "loc-pill area" : "loc-pill"}
                  style={{ cursor: "pointer" }}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={timePreset === "now" ? "loc-pill" : "loc-pill area"}
              onClick={cycleTimePreset}
              title="Preview curb rules by IST time of day"
              style={{ cursor: "pointer" }}
            >
              🕒 {timePresetLabel} ▾
            </button>
            {userLoc && (
              <span className="loc-pill">
                {t.yourGpsLabel}:{" "}
                {isUserInNagpur
                  ? t.gpsInCityTag
                  : t.gpsRemoteTag.replace("{km}", String(distToHubKm))}
              </span>
            )}
          </div>
          {renderFilterChips(false)}
          <div className="row-between">
            <span className="muted tabular">
              <strong>{visibleBays.length}</strong> {t.sideLanesWord} ({maxWalkM}m {t.withinWord})
            </span>
            {demoMode && <span className="badge warn">{t.demoBadge}</span>}
          </div>
        </div>

        {/* Mobile Draggable Header Bar */}
        <div
          className="mobile-sheet-toggle"
          onPointerDown={handleHeaderPointerDown}
          onPointerMove={handleHeaderPointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
        >
          <div className="sheet-handle" aria-hidden="true" />
          <div
            className="sheet-header-main"
            onClick={() => {
              if (sheetSnap === "minimized") {
                setSheetSnap("peek");
              } else if (sheetSnap === "peek") {
                setSheetSnap("expanded");
              }
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 800, color: "var(--ink-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {pin
                ? `${t.activeCheckIn} • ${pin.parking_name}`
                : focusedBay
                ? focusedBay.parking_name
                : `${visibleBays.length} ${t.sideLanesWord} • ${hubShortName}`}
            </span>
            <span className="sheet-subtitle-line">
              {focusedBay && !pin
                ? `${translateLegalStatus(focusedBay.legal_status, t)} • ${focusedBay.walking_distance_m}m • ${t.tariffSlab2h}`
                : sheetSnap === "minimized"
                ? topBay
                  ? `${topBay.parking_name} • ${topBay.walking_distance_m}m • ${t.tariffSlab2h}`
                  : t.sheetMinimizedHint
                : t.sheetTapPinHint}
            </span>
          </div>

          {focusedBay && !pin ? (
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
              <button
                type="button"
                className="btn sm primary-blue sheet-chevron-btn"
                aria-expanded={sheetSnap === "expanded"}
                onClick={() => setSheetSnap((cur) => (cur === "expanded" ? "peek" : "expanded"))}
              >
                {sheetSnap === "expanded" ? (
                  <ChevronDown size={15} />
                ) : (
                  <>
                    <ChevronUp size={15} /> {t.details}
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn sm sheet-close-btn"
                aria-label="Close selected lane"
                onClick={() => clearFocusedBay("minimized")}
              >
                <X size={15} />
              </button>
            </div>
          ) : sheetSnap === "minimized" ? (
            <button
              type="button"
              className="btn sm primary-blue sheet-chevron-btn"
              aria-expanded={false}
              onClick={() => setSheetSnap("peek")}
            >
              <ChevronUp size={15} /> {t.sheetAll} ({visibleBays.length})
            </button>
          ) : sheetSnap === "peek" ? (
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
              <button
                type="button"
                className="btn sm primary-blue sheet-chevron-btn"
                onClick={() => setSheetSnap("expanded")}
              >
                <ChevronUp size={15} /> {t.sheetAll}
              </button>
              <button
                type="button"
                className="btn sm sheet-close-btn"
                aria-label={t.sheetShowMap}
                title={t.sheetShowMap}
                onClick={() => setSheetSnap("minimized")}
              >
                <ChevronDown size={15} />
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
              <button
                type="button"
                className="btn sm sheet-chevron-btn"
                onClick={() => setSheetSnap("peek")}
              >
                <ChevronDown size={15} /> {t.sheetShowMap}
              </button>
              <button
                type="button"
                className="btn sm sheet-close-btn"
                aria-label="Minimize sheet"
                onClick={() => setSheetSnap("minimized")}
              >
                <X size={15} />
              </button>
            </div>
          )}
        </div>

        <div className="driver-cards-scroll">
          {!pin && isUserInNagpur && (
            <div className="chips-scroll" style={{ paddingBottom: 2, flexShrink: 0, minHeight: 36 }}>
              <button
                className={searchMode === "hub" ? "chip active-blue" : "chip"}
                onClick={() => setSearchMode("hub")}
              >
                {t.nearPrefix} {hubCityOnly}
              </button>
              <button
                className={searchMode === "gps" ? "chip active-blue" : "chip"}
                onClick={() => setSearchMode("gps")}
              >
                {t.nearMyGps}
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

          {pin &&
            userLoc &&
            !geofenceDismissed &&
            (() => {
              const distKm = approxKmBetween(userLoc.lat, userLoc.lon, pin.lat, pin.lon);
              // Trigger passive exit prompt when inside Nagpur (<20km) and >150m from parked bay
              const dLat = (userLoc.lat - pin.lat) * 111.0;
              const dLon = (userLoc.lon - pin.lon) * 103.0;
              const distM = Math.sqrt(dLat * dLat + dLon * dLon) * 1000;
              return distKm < 20 && distM > 150;
            })() && (
              <div className="card" style={{ background: "#FFFBEB", borderColor: "var(--status-amber)", gap: 8 }}>
                <div style={{ fontSize: 12.5, fontWeight: 800, color: "#92400E" }}>
                  {t.geofenceExitPrompt.replace("{name}", pin.parking_name)}
                </div>
                <div className="actions-grid-2">
                  <button className="btn sm primary-emerald" onClick={handleLeaveSpot}>
                    {t.geofenceLeaveNow}
                  </button>
                  <button className="btn sm" onClick={() => setGeofenceDismissed(true)}>
                    {t.geofenceStillParked}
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
              onExtendOnce={handleExtendOnce}
              onGateFreeze={handleGateFreeze}
            />
          )}

          {!pin && visibleBays.length === 0 && (() => {
            const overflow = OVERFLOW_LOTS[hub] || OVERFLOW_LOTS["ZONE-SIT"];
            return (
              <div className="card" style={{ gap: 8 }}>
                <span className="badge warn" style={{ alignSelf: "flex-start" }}>{t.overflowLotBadge}</span>
                <strong>{t.allFullTitle}</strong>
                <div className="muted">{t.allFullBody}</div>
                <div className="card" style={{ background: "var(--surface-subtle)", padding: "8px 10px", gap: 4 }}>
                  <strong style={{ fontSize: 13 }}>{overflow.name}</strong>
                  <div className="muted">{overflow.meta}</div>
                </div>
                <div className="actions-grid-2">
                  <a
                    className="btn sm primary-blue"
                    href={`https://www.google.com/maps/dir/?api=1&destination=${overflow.lat},${overflow.lon}&travelmode=driving`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Navigation size={14} /> {t.overflowLotNavigate}
                  </a>
                  <button className="btn sm" onClick={() => setMaxWalkM(1000)}>
                    {t.expandSearch}
                  </button>
                </div>
              </div>
            );
          })()}

          {!pin && focusedBay ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="selected-place-desktop-bar">
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => clearFocusedBay("expanded")}
                >
                  <ArrowLeft size={14} /> {t.backToAllLanes} ({visibleBays.length})
                </button>
                <strong style={{ fontSize: 14, color: "var(--ink-primary)", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {focusedBay.parking_name}
                </strong>
                <button
                  type="button"
                  className="btn sm sheet-close-btn"
                  aria-label="Close selected lane"
                  onClick={() => clearFocusedBay("minimized")}
                >
                  <X size={14} />
                </button>
              </div>

              {isMobileViewport() && sheetSnap === "peek" ? (
                <div className="card compact-sheet-card">
                  <div className="row-between" style={{ alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap", minWidth: 0 }}>
                      <span className={focusedBay.vehicle_fit === "2W_ONLY" ? "badge teal" : "badge blue"}>
                        {focusedBay.vehicle_fit === "2W_ONLY" ? <Bike size={11} /> : <Car size={11} />}{" "}
                        {focusedBay.vehicle_fit === "2W_ONLY"
                          ? t.fit2wOnly
                          : focusedBay.vehicle_fit === "ALL_4W_SUV"
                          ? t.fitAll4wSuv
                          : t.fitCompact4w}
                      </span>
                      <span className={focusedBay.verification_status === "Field_Verified" ? "badge ok" : "badge stale"}>
                        <ShieldCheck size={11} />{" "}
                        {focusedBay.verification_status === "Field_Verified"
                          ? t.verifiedBadge
                          : translateLegalStatus(focusedBay.legal_status, t)}
                      </span>
                      <span className={focusedBay.lighting_proxy?.includes("Lit") ? "badge ok" : "badge warn"}>
                        <Moon size={10} />{" "}
                        {focusedBay.lighting_proxy?.includes("Lit") ? t.eveningLitTag : t.eveningCheckTag}
                      </span>
                    </div>
                    <span className="tariff-chip-dark tabular">{t.tariffSlab2h}</span>
                  </div>

                  <div className="survey-gallery-2">
                    <div className="survey-tile" style={{ padding: 4, overflow: "hidden" }}>
                      <div style={{ width: "100%", height: 74, borderRadius: 6, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", background: "#E2E8F0" }}>
                        <StreetViewPhoto
                          path={focusedBay.local_streetview_front}
                          alt=""
                          style={{ width: "100%", height: 74, objectFit: "cover", borderRadius: 6 }}
                          fallback={<Camera size={20} color="var(--brand-blue)" />}
                        />
                      </div>
                      <span>{t.entranceAngle}</span>
                    </div>
                    <div className="survey-tile" style={{ padding: 4, overflow: "hidden" }}>
                      <div style={{ width: "100%", height: 74, borderRadius: 6, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", background: "#E2E8F0" }}>
                        <StreetViewPhoto
                          path={focusedBay.local_streetview_side}
                          alt=""
                          style={{ width: "100%", height: 74, objectFit: "cover", borderRadius: 6 }}
                          fallback={<Ruler size={20} color="var(--status-emerald)" />}
                        />
                      </div>
                      <span>{t.widthAngleLabel} (~{focusedBay.road_width_estimate_m || 7.0}m)</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="peek-expand-pill"
                    onClick={() => setSheetSnap("expanded")}
                  >
                    {t.swipeUpDetailsHint}
                  </button>

                  {focusedBay.parking_type === "On_Street_Side_Lane" && (
                    <div
                      style={{
                        background: "#ECFDF5",
                        border: "1.5px solid #10B981",
                        color: "#065F46",
                        borderRadius: 8,
                        padding: "5px 9px",
                        fontSize: 11.5,
                        fontWeight: 800,
                      }}
                    >
                      🛡️ {t.freeLaneShield}
                    </div>
                  )}

                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "4px 8px", background: "var(--surface-subtle)", borderRadius: 8 }}>
                    <span className="muted" style={{ fontSize: 11.5, fontWeight: 600 }}>Stay Duration:</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <button
                        type="button"
                        className="btn sm"
                        style={{ padding: "2px 8px", minHeight: 26 }}
                        onClick={() => setCustomParkMin((m) => Math.max(15, m - 15))}
                        aria-label="Decrease duration"
                      >
                        -15m
                      </button>
                      <strong style={{ fontSize: 12, minWidth: 44, textAlign: "center" }}>{customParkMin}m</strong>
                      <button
                        type="button"
                        className="btn sm"
                        style={{ padding: "2px 8px", minHeight: 26 }}
                        onClick={() => setCustomParkMin((m) => Math.min(240, m + 15))}
                        aria-label="Increase duration"
                      >
                        +15m
                      </button>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 8 }}>
                    <a
                      className="btn sm primary-blue"
                      href={`https://www.google.com/maps/dir/?api=1&destination=${focusedBay.entrance_latitude},${focusedBay.entrance_longitude}&travelmode=driving`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => {
                        const navInfo = { parking_id: focusedBay.parking_id, parking_name: focusedBay.parking_name };
                        setPendingNavBay(navInfo);
                        try { localStorage.setItem("sidelane_pending_nav_bay", JSON.stringify(navInfo)); } catch {}
                        postNavIntent({ parking_id: focusedBay.parking_id, session_token: getOrCreateSessionToken() }).catch(() => {});
                      }}
                    >
                      <Navigation size={14} /> {t.navigateEntrance}
                    </a>
                    <button
                      className="btn sm primary-emerald"
                      onClick={() => handleParkHere(focusedBay, customParkMin)}
                    >
                      <CheckCircle2 size={14} /> {t.parkHere} ({customParkMin}m)
                    </button>
                    <a
                      className="btn sm"
                      aria-label={t.shareBtn}
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `SideLane Nagpur: ${focusedBay.parking_name} (${focusedBay.walking_distance_m}m, ${t.tariffSlab2h}). https://www.google.com/maps/dir/?api=1&destination=${focusedBay.entrance_latitude},${focusedBay.entrance_longitude}`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Share2 size={14} />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="card" style={{ padding: 12, gap: 12 }}>
                  <LaneDetailsBody
                    bay={focusedBay}
                    vehicle={vehicle}
                    t={t}
                    onParkHere={(bay) => handleParkHere(bay)}
                    onReroute={(bay) => {
                      handleReroute(bay);
                      clearFocusedBay("expanded");
                    }}
                  />
                </div>
              )}
            </div>
          ) : (
            displayedBays.map((b) => {
            const isRank1 = visibleBays[0]?.parking_id === b.parking_id;
            const widthM = b.road_width_estimate_m || 7.0;
            const isCompact = widthM < 6.5;
            const isVerified = b.verification_status === "Field_Verified";
            const isPartner = b.parking_type === "Owner_Authorized_Micro_Lot";
            const compactLandmarks = cleanNearbyLandmarks(b.nearby_pois, 2);
            const fitLabel =
              b.vehicle_fit === "2W_ONLY"
                ? t.fit2wOnly
                : b.vehicle_fit === "ALL_4W_SUV"
                ? t.fitAll4wSuv
                : t.fitCompact4w;

            return (
              <div
                key={b.parking_id}
                className={`card compact-sheet-card ${isRank1 ? "rank1-card" : ""}`}
                onClick={() => focusBay(b)}
              >
                <div className="photo-first-row">
                  <div className="lane-thumb-box">
                    <StreetViewPhoto
                      path={b.local_streetview_front}
                      alt={b.parking_name}
                      fallback={
                        vehicle === "4W" ? (
                          <Car size={24} color="var(--brand-blue)" />
                        ) : (
                          <Bike size={24} color="var(--status-emerald)" />
                        )
                      }
                    />
                  </div>
                  <div className="lane-meta-col">
                    <div className="row-between" style={{ alignItems: "flex-start" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap", minWidth: 0 }}>
                        {isRank1 && <span className="badge warn">{t.rank1}</span>}
                        {b.occupancy_state === "FULL" && (
                          <span className="badge danger">FULL • {Math.round(b.occupancy_pct ?? 95)}%</span>
                        )}
                        {b.occupancy_state === "FILLING" && (
                          <span className="badge warn">FILLING • {Math.round(b.occupancy_pct ?? 70)}%</span>
                        )}
                        <span className={b.vehicle_fit === "2W_ONLY" ? "badge teal" : "badge blue"}>
                          {b.vehicle_fit === "2W_ONLY" ? <Bike size={11} /> : <Car size={11} />} {fitLabel}
                        </span>
                        <span className={isVerified ? "badge ok" : "badge stale"}>
                          <ShieldCheck size={11} /> {isVerified ? t.verifiedBadge : translateLegalStatus(b.legal_status, t)}
                        </span>
                        {isPartner && <span className="badge teal">{t.partnerBadge}</span>}
                        {b.active_curb_mode === "LOADING_BAY" && <span className="badge warn">{t.loadingPill}</span>}
                        {b.curb_use_mode === "FLEX_ZONE" && b.active_curb_mode !== "LOADING_BAY" && (
                          <span className="badge blue">{t.flexPill}</span>
                        )}
                      </div>
                      <span className="tariff-chip-dark tabular">{t.tariffSlab2h}</span>
                    </div>

                    <div style={{ fontWeight: 800, fontSize: 14.5, color: "var(--ink-primary)", lineHeight: 1.25 }}>
                      {b.parking_name}
                    </div>

                    <div className="muted tabular" style={{ fontSize: 11.5 }}>
                      {isUserInNagpur && searchMode === "gps"
                        ? `${t.walkFromYou}:`
                        : `${t.walkToLabel} ${hubCityOnly}:`}{" "}
                      <strong>{b.walking_distance_m}m</strong> ({b.walk_back_minutes} {t.minAbbr})
                      {compactLandmarks ? ` • ${compactLandmarks}` : ""}
                    </div>
                    {b.uses_hourly_prior && b.hourly_prior_label && (
                      <div className="muted" style={{ fontSize: 11, color: "#92400E", fontWeight: 600 }}>
                        ⏱ {b.hourly_prior_label}
                      </div>
                    )}
                  </div>
                </div>

                {vehicle === "4W" && isCompact && (
                  <div className="badge warn" style={{ alignSelf: "flex-start" }}>
                    <AlertTriangle size={12} /> {t.compactWarningTitle}
                  </div>
                )}

                <div className="actions-grid-2">
                  <a
                    className="btn sm primary-blue"
                    href={`https://www.google.com/maps/dir/?api=1&destination=${b.entrance_latitude},${b.entrance_longitude}&travelmode=driving`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Navigation size={14} /> {t.navigateEntrance}
                  </a>
                  <button
                    className="btn sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      focusBay(b);
                      if (isMobileViewport()) setSheetSnap("expanded");
                    }}
                  >
                    <Info size={14} /> {t.details}
                  </button>
                </div>
              </div>
            );
          })
          )}
        </div>
      </aside>

      {/* Full-Height Map Canvas */}
      <section className="driver-map-stage">
        {/* Separated 3-Part Location Header + Filter Chips + Collapsible Layers */}
        <div className="mobile-only-controls">
          <div className="mobile-location-card">
            <div className="mobile-top-row">
              <MapPin size={15} color="#EF4444" style={{ flexShrink: 0 }} />
              <select
                aria-label="Select Hub Zone"
                className="mobile-hub-select"
                value={destKey}
                onChange={(e) => handleSelectDestination(e.target.value)}
              >
                <optgroup label={t.anchorGroupHubs}>
                  {Object.keys(HUB_COORDS).map((id) => (
                    <option key={id} value={id}>
                      {t.destinationLabel}: {getHubLabel(id, t, true)}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={t.anchorGroupLandmarks}>
                  {DESTINATION_ANCHORS.map((a) => (
                    <option key={a.id} value={a.id}>
                      ★ {a.label}
                    </option>
                  ))}
                </optgroup>
              </select>
              <button
                className="btn sm mobile-recenter-btn"
                onClick={handleRecenter}
                aria-label={t.recenterAria}
                title={t.recenterAria}
              >
                <LocateFixed size={17} />
              </button>
            </div>
            <div className="location-meta-strip">
              <button
                type="button"
                className="loc-pill area"
                onClick={cycleWalkRadius}
                style={{ cursor: "pointer" }}
              >
                {t.searchAreaLabel}:{" "}
                {maxWalkM === 250
                  ? t.radiusQuickShort
                  : maxWalkM === 1000
                  ? t.radiusPeakShort
                  : t.radiusStdShort}{" "}
                ▾
              </button>
              <button
                type="button"
                className={timePreset === "now" ? "loc-pill" : "loc-pill area"}
                onClick={cycleTimePreset}
                style={{ cursor: "pointer" }}
              >
                🕒 {timePresetLabel} ▾
              </button>
              {userLoc && (
                <span className="loc-pill">
                  {t.yourGpsLabel}:{" "}
                  {isUserInNagpur
                    ? t.gpsInCityTag
                    : t.gpsRemoteTag.replace("{km}", String(distToHubKm))}
                </span>
              )}
            </div>
          </div>
          {renderFilterChips(true)}
        </div>

        {/* Mobile Collapsible Layers Tray (Hidden by default until user taps Layers) */}
        {layersOpen && (
          <div className="layers-popover-tray">
            <button
              className="btn sm layer-pill-btn"
              onClick={() => setMapStyle((s) => (s === "street" ? "satellite" : "street"))}
            >
              {mapStyle === "street" ? <Layers size={13} /> : <MapIcon size={13} />}
              <span>{mapStyle === "street" ? t.satelliteBtn : t.streetBtn}</span>
            </button>
            <button
              className={showLandmarks ? "btn sm primary-blue layer-pill-btn" : "btn sm layer-pill-btn"}
              onClick={() => setShowLandmarks((v) => !v)}
            >
              ★ {t.landmarksBtn}
            </button>
            <button
              className={showBoundary ? "btn sm primary-blue layer-pill-btn" : "btn sm layer-pill-btn"}
              onClick={() => setShowBoundary((v) => !v)}
            >
              {t.nagpurZoneBtn}
            </button>
          </div>
        )}

        {/* Map Layer Controls (Anchored cleanly above bottom sheet on mobile, lower z-index) */}
        <div className={`map-layer-dock snap-${sheetSnap}`}>
          <button
            className="btn sm layer-pill-btn"
            onClick={() => setMapStyle((s) => (s === "street" ? "satellite" : "street"))}
            aria-label="Toggle Street or Satellite view"
          >
            {mapStyle === "street" ? <Layers size={13} /> : <MapIcon size={13} />}
            <span>{mapStyle === "street" ? t.satelliteBtn : t.streetBtn}</span>
          </button>
          <button
            className={showLandmarks ? "btn sm primary-blue layer-pill-btn" : "btn sm layer-pill-btn"}
            onClick={() => setShowLandmarks((v) => !v)}
          >
            ★ {t.landmarksBtn}
          </button>
          <button
            className={showBoundary ? "btn sm primary-blue layer-pill-btn" : "btn sm layer-pill-btn"}
            onClick={() => setShowBoundary((v) => !v)}
          >
            {t.nagpurZoneBtn}
          </button>
        </div>

        <button
          className={rotateUnlocked ? "btn sm primary-blue map-recenter-desktop" : "btn sm map-recenter-desktop"}
          onClick={() => {
            const m = mapRef.current as (L.Map & { setBearing?: (b: number) => void; touchRotate?: { enable: () => void; disable: () => void } }) | null;
            if (mapBearing !== 0) {
              if (m?.setBearing) m.setBearing(0);
              setMapBearing(0);
              if (m?.touchRotate) m.touchRotate.disable();
              setRotateUnlocked(false);
              setToastMsg("Map reset to North (rotation locked for smooth zoom)");
            } else {
              const next = !rotateUnlocked;
              setRotateUnlocked(next);
              if (m?.touchRotate) {
                if (next) m.touchRotate.enable();
                else m.touchRotate.disable();
              }
              setToastMsg(next ? "360° map rotation unlocked (2-finger rotate)" : "Map rotation locked for smooth pinch-zoom");
            }
          }}
          aria-label="Compass / Toggle Map Rotation"
          title={rotateUnlocked ? "Tap to lock rotation / Reset North" : "Tap to unlock 360° rotation"}
          style={{ bottom: 64, padding: 6 }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" style={{ transform: `rotate(${-mapBearing}deg)`, transition: "transform 0.15s ease" }}>
            <polygon points="12,2 16,12 12,10 8,12" fill="#DC2626" />
            <polygon points="12,22 16,12 12,14 8,12" fill="#0F172A" />
          </svg>
        </button>

        <button
          className="btn sm map-recenter-desktop"
          onClick={handleRecenter}
          aria-label={t.recenterAria}
          title={t.recenterAria}
        >
          <LocateFixed size={16} />
        </button>

        {pendingNavBay && !pin && (
          <div
            className="card"
            style={{
              position: "absolute",
              top: 76,
              left: 12,
              right: 12,
              zIndex: 650,
              background: "#EFF6FF",
              border: "1.5px solid #2563EB",
              padding: "8px 12px",
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 700, color: "#1E3A8A" }}>
              Arrived at {pendingNavBay.parking_name}?
            </span>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                className="btn sm primary-emerald"
                onClick={() => {
                  const match = bays.find((b) => b.parking_id === pendingNavBay.parking_id);
                  if (match) handleParkHere(match, customParkMin);
                  else {
                    setPendingNavBay(null);
                    try { localStorage.removeItem("sidelane_pending_nav_bay"); } catch {}
                  }
                }}
              >
                I Parked Here
              </button>
              <button
                className="btn sm"
                onClick={() => {
                  setPendingNavBay(null);
                  try { localStorage.removeItem("sidelane_pending_nav_bay"); } catch {}
                }}
              >
                ✕
              </button>
            </div>
          </div>
        )}

        <div
          id="driver-leaflet-map"
          className={`leaflet-host ${mapStyle === "street" ? "muted-street-tiles" : ""}`}
        />
      </section>

      {toastMsg && (
        <div className={`driver-toast-float snap-${sheetSnap}`} role="status" aria-live="polite">
          <span style={{ fontSize: 12, fontWeight: 600, flex: 1, minWidth: 0 }}>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg("")}
            aria-label="Dismiss message"
            style={{ background: "none", border: "none", color: "#94A3B8", cursor: "pointer", fontWeight: 700, flexShrink: 0 }}
          >
            ✕
          </button>
        </div>
      )}

      {detailBay && (
        <LaneDetailModal
          bay={bays.find((b) => b.parking_id === detailBay.parking_id) || detailBay}
          vehicle={vehicle}
          t={t}
          onClose={() => setDetailBay(null)}
          onParkHere={handleParkHere}
        />
      )}
    </div>
  );
}
