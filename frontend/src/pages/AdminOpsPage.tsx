import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  PlusCircle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  XCircle,
} from "lucide-react";
import StaffAuthCard, { loadStaffSession } from "../components/StaffAuthCard";
import {
  API_BASE,
  auditParkingLocation,
  createStaffUser,
  fetchAuditLogs,
  fetchComplaints,
  fetchNearbyParking,
  patchComplaint,
  type ParkingCandidate,
  type StaffSession,
} from "../lib/api";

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
  const [candidates, setCandidates] = useState<ParkingCandidate[]>([]);
  const [session, setSession] = useState<StaffSession | null>(() => loadStaffSession());
  const [err, setErr] = useState<string>("");
  const [auditMsg, setAuditMsg] = useState<string>("");
  const [filter, setFilter] = useState<"all" | "quarantined" | "complaints" | "audit">("all");
  const [auditLogs, setAuditLogs] = useState<
    Array<{ id: string; action: string; parking_id: string; actor: string; created_at: string }>
  >([]);

  // Create Staff Account form
  const [newStaffName, setNewStaffName] = useState<string>("");
  const [newStaffRole, setNewStaffRole] = useState<"shopkeeper" | "watchman" | "verifier" | "admin">("shopkeeper");
  const [newStaffZone, setNewStaffZone] = useState<string>("ZONE-SIT");
  const [staffCreatedMsg, setStaffCreatedMsg] = useState<string>("");

  // Add Surveyed Side Lane form (ui_06 / ss_8)
  const [laneName, setLaneName] = useState<string>("");
  const [laneZone, setLaneZone] = useState<string>("Sitabuldi");
  const [laneLat, setLaneLat] = useState<string>("21.1432");
  const [laneLon, setLaneLon] = useState<string>("79.0806");
  const [laneWidth, setLaneWidth] = useState<string>("6.5");
  const [laneMsg, setLaneMsg] = useState<string>("");

  const isAuthorizedOfficial = Boolean(
    session && (session.role === "admin" || session.role === "verifier")
  );

  const load = () => {
    setErr("");
    if (!isAuthorizedOfficial) return;
    fetchComplaints()
      .then(setData)
      .catch((e) => setErr(String(e)));
    fetchNearbyParking(21.1436, 79.0835, "2W", 1000)
      .then((d) => setCandidates(d.results))
      .catch(() => {});
    fetchAuditLogs()
      .then((res) => setAuditLogs(res.logs))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [session?.role, session?.access_token]);

  const handleAudit = async (
    parkingId: string,
    newStatus: "Field_Verified" | "Rejected"
  ) => {
    setAuditMsg("");
    if (!session) {
      setAuditMsg("401: Please sign in above as verifier or admin to audit locations.");
      return;
    }
    try {
      const res = await auditParkingLocation(
        parkingId,
        { new_status: newStatus, notes: "Field Audit Gate review" },
        session.access_token
      );
      setCandidates((prev) =>
        prev.map((c) =>
          c.parking_id === parkingId
            ? { ...c, verification_status: res.verification_status }
            : c
        )
      );
      setAuditMsg(
        `Audited ${parkingId} -> ${res.verification_status} (by ${res.audited_by})`
      );
      load();
    } catch (ex) {
      setAuditMsg(ex instanceof Error ? ex.message : "Audit failed");
    }
  };

  const handleAddLane = async (e: React.FormEvent) => {
    e.preventDefault();
    setLaneMsg("");
    if (!laneName.trim()) {
      setLaneMsg("Enter a side-lane name.");
      return;
    }
    if (!session) {
      setLaneMsg("401: Sign in above as verifier or admin to add lanes.");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/verification/parking`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          parking_name: laneName.trim(),
          zone: laneZone,
          entrance_latitude: Number(laneLat),
          entrance_longitude: Number(laneLon),
          road_width_estimate_m: Number(laneWidth) || 6.5,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(`${res.status}: ${body.detail || "Add lane failed"}`);
      setLaneMsg(`Added ${body.parking_id} (${body.verification_status}) to ${laneZone}.`);
      setLaneName("");
      load();
    } catch (ex) {
      setLaneMsg(ex instanceof Error ? ex.message : "Add lane error");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="row-between" style={{ flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
            NMC Field Audit, Triage &amp; Governance Console
          </h2>
          <div className="muted">
            Restricted to Authorized NMC Officials &amp; Auditors — 2-Report Quarantine, Field Verification Gate, Staff &amp; Lane Studio
          </div>
        </div>
        {isAuthorizedOfficial && (
          <button className="btn sm primary-blue" onClick={load}>
            <RefreshCw size={14} /> Refresh
          </button>
        )}
      </div>

      <StaffAuthCard session={session} onSessionChange={setSession} />

      {!isAuthorizedOfficial ? (
        <div className="card" style={{ borderColor: "var(--status-crimson)", background: "#FEF2F2" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, color: "#991B1B" }}>
            <ShieldAlert size={18} />
            {session
              ? `403 Forbidden — Role "${session.role}" cannot access NMC Field Audit & Staff Provisioning`
              : "401 Unauthorized — Sign in with an NMC Admin or Field Auditor account above"}
          </div>
          <div className="muted" style={{ marginTop: 4, color: "#7F1D1D" }}>
            This panel exists solely for municipal officials to enforce physical lane safety gates (GPS, width, lighting, consent), clear 2-report circuit-breaker quarantines, and manage scoped verifier accounts.
          </div>
        </div>
      ) : (
        <>

      {/* Summary Counter Strip (ss_7) */}
      <div className="kpi-grid">
        <div className="card">
          <div className="muted">Quarantined (2h Pause)</div>
          <div className="kpi-value tabular">{data?.quarantined_lanes.length ?? 0}</div>
        </div>
        <div className="card">
          <div className="muted">Total Complaints</div>
          <div className="kpi-value tabular">{data?.total_complaints ?? 0}</div>
        </div>
        <div className="card">
          <div className="muted">Audit Candidates</div>
          <div className="kpi-value tabular">{candidates.length}</div>
        </div>
        <div className="card">
          <div className="muted">Audit Trail Entries</div>
          <div className="kpi-value tabular">{auditLogs.length}</div>
        </div>
      </div>

      <div className="chips-scroll">
        <button
          className={filter === "all" ? "chip active-blue" : "chip"}
          onClick={() => setFilter("all")}
        >
          All Queues
        </button>
        <button
          className={filter === "audit" ? "chip active-blue" : "chip"}
          onClick={() => setFilter("audit")}
        >
          Field Audit Gate ({candidates.length})
        </button>
        <button
          className={filter === "quarantined" ? "chip active-blue" : "chip"}
          onClick={() => setFilter("quarantined")}
        >
          Quarantined ({data?.quarantined_lanes.length ?? 0})
        </button>
        <button
          className={filter === "complaints" ? "chip active-blue" : "chip"}
          onClick={() => setFilter("complaints")}
        >
          Complaints ({data?.total_complaints ?? 0})
        </button>
      </div>

      {err && <div className="card alert-card">{err}</div>}
      {auditMsg && (
        <div className={auditMsg.startsWith("40") ? "card alert-card" : "card saved-card"}>
          <strong>{auditMsg}</strong>
        </div>
      )}

      {/* 2-Column Command Board (ui_06 / ui_09 / ss_7) */}
      <div className="console-split-2">
        {/* Left Column: Triage & Field Audit */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {data && (filter === "all" || filter === "quarantined") && (
            <div className="card">
              <div className="row-between">
                <strong style={{ fontSize: 15 }}>Quarantined Lanes ({data.quarantined_lanes.length})</strong>
                <span className="badge danger">Circuit Breaker</span>
              </div>
              {data.quarantined_lanes.length === 0 ? (
                <div className="muted">No lanes currently quarantined by the 2-report circuit breaker.</div>
              ) : (
                data.quarantined_lanes.map((q) => (
                  <div key={q.parking_id} className="card alert-card">
                    <div className="row-between">
                      <strong>{q.parking_id} — {q.parking_name}</strong>
                      <span className="badge danger"><ShieldAlert size={12} /> Auto-Paused</span>
                    </div>
                    <div className="muted tabular">Zone: {q.zone} • Until: {q.temporarily_blocked_until}</div>
                  </div>
                ))
              )}
            </div>
          )}

          {data && (filter === "all" || filter === "complaints") && (
            <div className="card">
              <div className="row-between">
                <strong style={{ fontSize: 15 }}>Incident &amp; Complaint Triage ({data.total_complaints})</strong>
                <span className="badge warn">Live Queue</span>
              </div>
              {data.complaints.length === 0 ? (
                <div className="muted">No driver or shopkeeper complaints logged yet.</div>
              ) : (
                data.complaints.map((c) => (
                  <div key={c.id} className="card">
                    <div className="row-between">
                      <strong>{c.parking_id} • {c.category.replace(/_/g, " ")}</strong>
                      <span className={c.status === "RESOLVED" ? "badge ok" : c.category === "Overcharging" ? "badge danger" : "badge warn"}>
                        <AlertTriangle size={12} /> {c.status}
                      </span>
                    </div>
                    <div className="muted">Role: <strong>{c.reporter_role}</strong> • {c.note || "No note"}</div>
                    {c.status !== "RESOLVED" && (
                      <div className="actions-grid-2">
                        <button
                          className="btn sm primary-emerald"
                          onClick={async () => {
                            if (!session) {
                              setAuditMsg("401: Sign in above to resolve complaints.");
                              return;
                            }
                            try {
                              await patchComplaint(c.id, { status: "RESOLVED", clear_quarantine: true }, session.access_token);
                              load();
                            } catch (ex) {
                              setAuditMsg(ex instanceof Error ? ex.message : "Failed");
                            }
                          }}
                        >
                          Mark Resolved &amp; Clear 2h Pause
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {(filter === "all" || filter === "audit") && (
            <div className="card">
              <div className="row-between">
                <strong style={{ fontSize: 15 }}>Field Verification Audit Gate</strong>
                <span className="badge blue">{candidates.length} Candidates</span>
              </div>
              {candidates.slice(0, 5).map((c) => (
                <div key={c.parking_id} className="card" style={{ background: "var(--surface-subtle)" }}>
                  <div className="row-between" style={{ flexWrap: "wrap" }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      {c.local_streetview_front && (
                        <img
                          src={`${API_BASE}/${c.local_streetview_front}`}
                          alt={c.parking_name}
                          loading="lazy"
                          style={{ width: 48, height: 48, borderRadius: 6, objectFit: "cover", border: "1px solid var(--border-default)" }}
                        />
                      )}
                      <div>
                        <strong style={{ fontSize: 13 }}>{c.parking_id} — {c.parking_name}</strong>
                        <div className="muted">Zone: {c.zone} • ~{c.road_width_estimate_m || 7.0}m • Score {c.suitability_score}</div>
                      </div>
                    </div>
                    <span className={c.verification_status === "Field_Verified" ? "badge ok" : c.verification_status === "Rejected" ? "badge danger" : "badge stale"}>
                      <ShieldCheck size={12} /> {c.verification_status}
                    </span>
                  </div>
                  <div className="actions-grid-2">
                    <button className="btn sm primary-emerald" onClick={() => handleAudit(c.parking_id, "Field_Verified")}>
                      <CheckCircle2 size={14} /> Promote Verified
                    </button>
                    <button className="btn sm danger-outline" onClick={() => handleAudit(c.parking_id, "Rejected")}>
                      <XCircle size={14} /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Add Lane, Staff Provisioning, Audit Log */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <form className="card" onSubmit={handleAddLane}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, fontSize: 15 }}>
              <PlusCircle size={16} /> Add Surveyed Side Lane
            </div>
            <input
              type="text"
              aria-label="Lane Name"
              placeholder="e.g. Modi Lane #3"
              value={laneName}
              onChange={(e) => setLaneName(e.target.value)}
            />
            <div className="actions-grid-2">
              <select aria-label="Lane Zone" value={laneZone} onChange={(e) => setLaneZone(e.target.value)}>
                <option value="Sitabuldi">Sitabuldi</option>
                <option value="Dharampeth">Dharampeth</option>
                <option value="Sadar">Sadar</option>
              </select>
              <input
                type="text"
                aria-label="Width (m)"
                placeholder="Width m"
                value={laneWidth}
                onChange={(e) => setLaneWidth(e.target.value)}
              />
            </div>
            <div className="actions-grid-2">
              <input type="text" aria-label="Latitude" value={laneLat} onChange={(e) => setLaneLat(e.target.value)} />
              <input type="text" aria-label="Longitude" value={laneLon} onChange={(e) => setLaneLon(e.target.value)} />
            </div>
            <button type="submit" className="btn primary-emerald">Save Location &amp; Run Geo Guard</button>
            {laneMsg && <div className="muted" style={{ fontWeight: 700 }}>{laneMsg}</div>}
          </form>

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, fontSize: 15 }}>
              <UserPlus size={16} /> Create Verifier / Watchman Account
            </div>
            <input
              type="text"
              aria-label="Staff Full Name"
              placeholder="e.g. Rajesh Kulkarni"
              value={newStaffName}
              onChange={(e) => setNewStaffName(e.target.value)}
            />
            <div className="actions-grid-2">
              <select
                aria-label="Staff Role"
                value={newStaffRole}
                onChange={(e) => setNewStaffRole(e.target.value as "shopkeeper" | "watchman" | "verifier" | "admin")}
              >
                <option value="shopkeeper">Shopkeeper</option>
                <option value="watchman">Watchman</option>
                <option value="verifier">Verifier</option>
                <option value="admin">Admin</option>
              </select>
              <select aria-label="Assigned Zone" value={newStaffZone} onChange={(e) => setNewStaffZone(e.target.value)}>
                <option value="ZONE-SIT">ZONE-SIT</option>
                <option value="ZONE-DHA">ZONE-DHA</option>
                <option value="ZONE-SAD">ZONE-SAD</option>
              </select>
            </div>
            <button
              className="btn primary-blue"
              onClick={async () => {
                if (!newStaffName.trim()) {
                  setStaffCreatedMsg("Enter staff full name first.");
                  return;
                }
                if (!session) {
                  setStaffCreatedMsg("401: Sign in above as admin to create staff accounts.");
                  return;
                }
                try {
                  const created = await createStaffUser(
                    { full_name: newStaffName.trim(), role: newStaffRole, zone: newStaffZone },
                    session.access_token
                  );
                  setStaffCreatedMsg(`Created ${created.user_id} (${created.role} • ${created.zone}).`);
                  setNewStaffName("");
                  load();
                } catch (ex) {
                  setStaffCreatedMsg(ex instanceof Error ? ex.message : "Failed to create account");
                }
              }}
            >
              Create Scoped Account
            </button>
            {staffCreatedMsg && <div className="muted" style={{ fontWeight: 700 }}>{staffCreatedMsg}</div>}
          </div>

          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--border-default)" }}>
              <strong style={{ fontSize: 14 }}>Immutable Audit Log (audit_logs)</strong>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Target</th>
                  <th>Action</th>
                  <th>Actor</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="muted">No audit events recorded in this session yet.</td>
                  </tr>
                ) : (
                  auditLogs.map((a) => (
                    <tr key={a.id}>
                      <td className="mono-id">{a.id}</td>
                      <td className="mono-id">{a.parking_id}</td>
                      <td><span className="badge ok">{a.action}</span></td>
                      <td className="muted">{a.actor}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
}
