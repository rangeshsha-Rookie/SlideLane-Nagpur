import { useEffect, useState } from "react";
import { fetchZoneAnalytics } from "../lib/api";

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

export default function NmcDashboard() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [err, setErr] = useState<string>("");

  useEffect(() => {
    fetchZoneAnalytics()
      .then(setData)
      .catch((e) => setErr(String(e)));
  }, []);

  return (
    <div className="single-panel">
      <div className="row-between">
        <h2>NMC Analytics &amp; Kerbside Impact Dashboard (Module 4)</h2>
        {data && <span className="badge warn">{data.data_classification}</span>}
      </div>
      {err && <p className="muted">{err}</p>}
      {data && (
        <>
          <div className="kpi-grid">
            <div className="card">
              <div className="muted">SFpark Healthy Kerb Band</div>
              <strong>{data.sfpark_target_kerb_occupancy_pct}</strong>
            </div>
            <div className="card">
              <div className="muted">Sitabuldi Congestion Loss</div>
              <strong>{data.sitabuldi_congestion_benchmark}</strong>
            </div>
            <div className="card">
              <div className="muted">Live Occupancy Reports</div>
              <strong>{data.total_occupancy_reports}</strong>
            </div>
            <div className="card">
              <div className="muted">Driver Check-In / Out Events</div>
              <strong>{data.total_driver_events}</strong>
            </div>
          </div>

          <h3 style={{ marginTop: 18 }}>3-Zone Coverage &amp; Suitability</h3>
          <div className="kpi-grid">
            {data.zones.map((z) => (
              <div key={z.zone} className="card">
                <strong>{z.zone}</strong>
                <div className="muted">
                  Total Candidates: {z.total_locations} | Active: {z.active_locations} | Quarantined:{" "}
                  {z.quarantined_locations}
                </div>
                <div>Avg Suitability Score: <b>{z.avg_suitability_score}/100</b></div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
