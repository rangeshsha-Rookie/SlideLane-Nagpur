import { useEffect, useState } from "react";
import { fetchComplaints } from "../lib/api";

interface ComplaintsResponse {
  total_complaints: number;
  quarantined_lanes: Array<{
    parking_id: string;
    parking_name: string;
    zone: string;
    temporarily_blocked_until: string;
  }>;
  complaints: Array<{
    id: string;
    parking_id: string;
    category: string;
    reporter_role: string;
    status: string;
    note: string;
    created_at: string;
  }>;
}

export default function AdminOpsPage() {
  const [data, setData] = useState<ComplaintsResponse | null>(null);
  const [err, setErr] = useState<string>("");

  const load = () => {
    fetchComplaints()
      .then(setData)
      .catch((e) => setErr(String(e)));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="single-panel">
      <div className="row-between">
        <h2>Admin Ops &amp; Circuit-Breaker Quarantine Queue (Module 3)</h2>
        <button className="btn primary" onClick={load}>
          Refresh
        </button>
      </div>
      {err && <p className="muted">{err}</p>}
      {data && (
        <>
          <h3>Quarantined Lanes ({data.quarantined_lanes.length})</h3>
          <div className="cards-list">
            {data.quarantined_lanes.length === 0 && (
              <div className="card muted">No lanes currently quarantined by circuit breaker.</div>
            )}
            {data.quarantined_lanes.map((q) => (
              <div key={q.parking_id} className="card alert">
                <strong>
                  {q.parking_id} — {q.parking_name}
                </strong>
                <div className="muted">
                  Zone: {q.zone} | Blocked until: {q.temporarily_blocked_until}
                </div>
              </div>
            ))}
          </div>

          <h3 style={{ marginTop: 18 }}>Recent Complaints ({data.total_complaints})</h3>
          <div className="cards-list">
            {data.complaints.map((c) => (
              <div key={c.id} className="card">
                <strong>
                  {c.id} — {c.parking_id} ({c.category})
                </strong>
                <div className="muted">
                  Role: {c.reporter_role} | Status: {c.status} | {c.note || "No note"}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
