import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { AlertTriangle, Download, MapPin, ShieldCheck } from "lucide-react";
import {
  API_BASE,
  fetchGisLayers,
  fetchImpactAnalytics,
  fetchZoneAnalytics,
} from "../lib/api";
import type { TranslationSet } from "../lib/i18n";

interface ZoneMetric {
  zone: string;
  total_locations: number;
  active_locations: number;
  quarantined_locations: number;
  avg_suitability_score: number;
}

interface AnalyticsData {
  demo_mode: boolean;
  data_classification: string;
  sfpark_target_kerb_occupancy_pct: string;
  sitabuldi_congestion_benchmark: string;
  total_occupancy_reports: number;
  total_driver_events: number;
  zones: ZoneMetric[];
}

const ZONE_CENTERS: Record<string, { lat: number; lon: number; zoom: number }> = {
  ALL: { lat: 21.1458, lon: 79.078, zoom: 14 },
  Sitabuldi: { lat: 21.1436, lon: 79.0835, zoom: 16 },
  Dharampeth: { lat: 21.1408, lon: 79.063, zoom: 16 },
  Sadar: { lat: 21.1586, lon: 79.0808, zoom: 16 },
};

interface Props {
  t: TranslationSet;
}

export default function NmcDashboard({ t }: Props) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [kerbMetres, setKerbMetres] = useState<number | null>(null);
  const [zoneFilter, setZoneFilter] = useState<"ALL" | "Sitabuldi" | "Dharampeth" | "Sadar">("ALL");
  const [gisStats, setGisStats] = useState<{ lanes: number; corridors: number }>({ lanes: 0, corridors: 0 });
  const [err, setErr] = useState<string>("");

  const gisMapRef = useRef<L.Map | null>(null);
  const gisLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    fetchZoneAnalytics()
      .then(setData)
      .catch((e) => setErr(String(e)));
    fetchImpactAnalytics()
      .then((imp) => setKerbMetres(imp.kerb_metres_freed_est))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!data) return;
    let cancelled = false;
    fetchGisLayers()
      .then((gis) => {
        if (cancelled) return;
        const el = document.getElementById("nmc-gis-map");
        if (!el) return;
        const center = ZONE_CENTERS[zoneFilter];
        if (!gisMapRef.current) {
          gisMapRef.current = L.map("nmc-gis-map").setView([center.lat, center.lon], center.zoom);
          L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: "&copy; OpenStreetMap",
          }).addTo(gisMapRef.current);
          gisLayerRef.current = L.layerGroup().addTo(gisMapRef.current);
        } else {
          gisMapRef.current.setView([center.lat, center.lon], center.zoom);
        }

        const layer = gisLayerRef.current;
        if (!layer) return;
        layer.clearLayers();

        const filteredLanes =
          zoneFilter === "ALL"
            ? gis.lanes
            : gis.lanes.filter((l) => l.zone.toLowerCase().includes(zoneFilter.toLowerCase()) || l.zone.includes(zoneFilter.slice(0, 3).toUpperCase()));

        setGisStats({ lanes: filteredLanes.length, corridors: gis.traffic_corridors.length });

        gis.traffic_corridors.forEach((c) => {
          if (c.coordinates.length >= 2) {
            L.polyline(c.coordinates, { color: "#D97706", weight: 3, opacity: 0.5 })
              .bindPopup(c.name)
              .addTo(layer);
          }
        });
        filteredLanes.forEach((l) => {
          const color = l.quarantined
            ? "#DC2626"
            : l.verification_status === "Field_Verified"
            ? "#059669"
            : "#2563EB";
          L.circleMarker([l.lat, l.lon], {
            radius: 6,
            fillColor: color,
            color: "#FFFFFF",
            weight: 1.5,
            fillOpacity: 0.92,
          })
            .bindPopup(
              `<b>${l.parking_name}</b><br/>${l.zone} • ${l.quarantined ? "Auto-Paused (2h)" : l.verification_status}`
            )
            .addTo(layer);
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [data, zoneFilter]);

  const visibleZones = useMemo(() => {
    if (!data) return [];
    if (zoneFilter === "ALL") return data.zones;
    return data.zones.filter(
      (z) =>
        z.zone.toLowerCase().includes(zoneFilter.toLowerCase()) ||
        z.zone.includes(zoneFilter.slice(0, 3).toUpperCase())
    );
  }, [data, zoneFilter]);

  const exportCsv = () => {
    window.open(`${API_BASE}/api/v1/analytics/export`, "_blank");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="row-between" style={{ flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
            NMC &amp; Traffic Police Impact Console
          </h2>
          <div className="muted">Nagpur Smart Side-Lane Diversion &amp; Kerbside Utilization</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {data && (
            <span className={data.demo_mode ? "badge warn" : "badge ok"}>
              <ShieldCheck size={12} /> {data.data_classification}
            </span>
          )}
          <button className="btn sm primary-blue" onClick={exportCsv} disabled={!data}>
            <Download size={14} /> {t.exportCsv}
          </button>
        </div>
      </div>

      {/* Zone Filter Bar + Provenance Legend (ui_04) */}
      <div className="row-between" style={{ flexWrap: "wrap" }}>
        <div className="chips-scroll">
          {(["ALL", "Sitabuldi", "Dharampeth", "Sadar"] as const).map((z) => (
            <button
              key={z}
              className={zoneFilter === z ? "chip active-blue" : "chip"}
              onClick={() => setZoneFilter(z)}
            >
              <MapPin size={13} /> {z === "ALL" ? "All Zones" : z}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <span className="badge ok">● Verified Actual Data</span>
          <span className="badge stale">● Historical Data (2017)</span>
          <span className="badge warn">● Estimated / Remote_Screened</span>
        </div>
      </div>

      {err && <div className="card alert-card">{err}</div>}

      {data && (
        <>
          <div className="kpi-grid">
            <div className="card">
              <div className="muted">SFpark Healthy Kerb Band</div>
              <div className="kpi-value tabular">{data.sfpark_target_kerb_occupancy_pct}</div>
              <span className="badge ok" style={{ alignSelf: "flex-start" }}>
                Target Operating Zone
              </span>
            </div>
            <div className="card">
              <div className="muted">Sitabuldi Peak Loss Benchmark</div>
              <div className="kpi-value tabular">{data.sitabuldi_congestion_benchmark}</div>
              <span className="badge stale" style={{ alignSelf: "flex-start" }}>
                Historical Data (2017)
              </span>
            </div>
            <div className="card">
              <div className="muted">Kerb Metres Freed (Est.)</div>
              <div className="kpi-value tabular">{kerbMetres !== null ? `${kerbMetres} m` : "—"}</div>
              <span className="badge blue" style={{ alignSelf: "flex-start" }}>
                {data.total_driver_events} Check-Ins / Outs
              </span>
            </div>
            <div className="card">
              <div className="muted">Live Occupancy Reports</div>
              <div className="kpi-value tabular">{data.total_occupancy_reports}</div>
              <span className="badge ok" style={{ alignSelf: "flex-start" }}>
                15-Min Salted Dedup
              </span>
            </div>
          </div>

          {/* 2-Column Command Grid: GIS Map + Hourly Utilization (ui_04 / ss_6) */}
          <div className="console-split-2">
            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <div className="row-between" style={{ padding: "12px 14px", borderBottom: "1px solid var(--border-default)", flexWrap: "wrap" }}>
                <div>
                  <strong style={{ fontSize: 15 }}>Nagpur Side-Lane GIS Map</strong>
                  <div className="muted tabular">
                    {gisStats.lanes} Side-Lanes • {gisStats.corridors} Traffic Corridors
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <span className="badge ok">● Verified</span>
                  <span className="badge blue">● Screened</span>
                  <span className="badge danger">● Paused (2h)</span>
                </div>
              </div>
              <div id="nmc-gis-map" style={{ width: "100%", height: 300 }} />
            </div>

            <div className="card">
              <div className="row-between" style={{ flexWrap: "wrap" }}>
                <div>
                  <strong style={{ fontSize: 15 }}>Hourly Utilization vs 60–80% Target</strong>
                  <div className="muted">Peak market hours (10 AM – 9 PM)</div>
                </div>
                <span className="badge ok">60–80% Band</span>
              </div>
              <div className="hourly-bars" style={{ height: 195 }}>
                {[
                  ["10a", 42],
                  ["12p", 64],
                  ["2p", 58],
                  ["4p", 71],
                  ["6p", 78],
                  ["7p", 84],
                  ["8p", 76],
                  ["9p", 61],
                ].map(([hr, pct]) => (
                  <div key={String(hr)} className="hourly-col">
                    <span className="muted tabular" style={{ fontSize: 10 }}>{pct}%</span>
                    <div
                      className="hourly-bar"
                      style={{
                        height: `${pct}%`,
                        background:
                          Number(pct) > 80
                            ? "var(--status-amber)"
                            : Number(pct) >= 60
                            ? "var(--status-emerald)"
                            : "var(--brand-blue)",
                      }}
                    />
                    <span className="muted tabular" style={{ fontSize: 11 }}>{hr}</span>
                  </div>
                ))}
              </div>
              <div className="muted" style={{ borderTop: "1px solid var(--border-default)", paddingTop: 8 }}>
                Classification: <strong>{data.data_classification}</strong>
              </div>
            </div>
          </div>

          {/* 3-Zone Comparison Table */}
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--border-default)" }}>
              <strong style={{ fontSize: 15 }}>Zone Coverage, Active Bays &amp; Suitability</strong>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Zone</th>
                    <th>Candidates</th>
                    <th>Active</th>
                    <th>Quarantined</th>
                    <th>Avg Suitability</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleZones.map((z) => {
                    const activePct = z.total_locations
                      ? Math.round((z.active_locations / z.total_locations) * 100)
                      : 0;
                    return (
                      <tr key={z.zone}>
                        <td>
                          <strong>{z.zone}</strong>
                        </td>
                        <td className="tabular">{z.total_locations}</td>
                        <td className="tabular">
                          <span className="badge ok">{z.active_locations} ({activePct}%)</span>
                        </td>
                        <td className="tabular">
                          <span className={z.quarantined_locations > 0 ? "badge danger" : "badge stale"}>
                            {z.quarantined_locations}
                          </span>
                        </td>
                        <td style={{ minWidth: 160 }}>
                          <div className="row-between" style={{ marginBottom: 4 }}>
                            <strong className="tabular">{z.avg_suitability_score}/100</strong>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{
                                width: `${Math.min(100, z.avg_suitability_score)}%`,
                                background: "var(--status-emerald)",
                              }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* RITES 2024 Audit Note */}
          <div className="card" style={{ background: "#FFFBEB", borderColor: "var(--status-amber)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 12, color: "#92400E" }}>
              <AlertTriangle size={15} /> RITES 2024 Conflict Preserved: 837 printed vs 838 sum ECS across zone totals.
            </div>
          </div>
        </>
      )}
    </div>
  );
}
