import { useEffect, useState } from "react";
import {
  fetchNearbyParking,
  postComplaint,
  postDriverEvent,
  postOccupancyReport,
  type ParkingCandidate,
} from "../lib/api";
import { getOrCreateSessionToken } from "../lib/offlineCache";

export default function VerifierPage() {
  const [lanes, setLanes] = useState<ParkingCandidate[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [feedback, setFeedback] = useState<string>("");
  const [passAmount, setPassAmount] = useState<number>(10);
  const [passesToday, setPassesToday] = useState<number>(() =>
    Number(localStorage.getItem("sidelane_watchman_passes") || "14")
  );
  const [shareEarned, setShareEarned] = useState<number>(() =>
    Number(localStorage.getItem("sidelane_watchman_share") || "70")
  );

  useEffect(() => {
    fetchNearbyParking(21.1436, 79.0835, "2W", 1200)
      .then((d) => {
        setLanes(d.results);
        if (d.results.length) setSelectedId(d.results[0].parking_id);
      })
      .catch(() => setFeedback("Backend offline — start FastAPI on :8000"));
  }, []);

  const sendState = async (pct: number, label: string) => {
    if (!selectedId) return;
    try {
      const res = await postOccupancyReport({
        parking_id: selectedId,
        reported_pct: pct,
        reporter_role: "shopkeeper",
        session_token: `${getOrCreateSessionToken()}-${Date.now()}`,
      });
      setFeedback(`Updated ${selectedId} to ${label} (live state: ${res.state}, ${res.occupancy_pct}%)`);
    } catch (e) {
      setFeedback(String(e));
    }
  };

  const flagBlocked = async () => {
    if (!selectedId) return;
    try {
      const res = await postComplaint({
        parking_id: selectedId,
        category: "Blocked_Encroached",
        reporter_role: "shopkeeper",
        session_token: `${getOrCreateSessionToken()}-blk`,
        note: "Shopkeeper 1-tap Overflow Brake",
      });
      setFeedback(
        res.quarantined
          ? `Lane ${selectedId} auto-quarantined for 120m (hidden from driver recommendations).`
          : "Block flag recorded."
      );
    } catch (e) {
      setFeedback(String(e));
    }
  };

  const issuePassSlip = async () => {
    if (!selectedId) return;
    try {
      await postDriverEvent({
        parking_id: selectedId,
        event_type: "CHECK_IN",
        vehicle_type: passAmount <= 5 ? "2W" : "4W",
        session_token: `pass-${Date.now()}`,
        pass_issued_inr: passAmount,
      });
      const nextPasses = passesToday + 1;
      const nextShare = shareEarned + Math.round(passAmount * 0.5);
      setPassesToday(nextPasses);
      setShareEarned(nextShare);
      localStorage.setItem("sidelane_watchman_passes", String(nextPasses));
      localStorage.setItem("sidelane_watchman_share", String(nextShare));
      setFeedback(`Issued digital ₹${passAmount} NMC pass slip & logged CHECK_IN on ${selectedId}.`);
    } catch (e) {
      setFeedback(String(e));
    }
  };

  return (
    <div className="single-panel">
      <h2>Shopkeeper "Overflow Brake" &amp; Attendant Pass Slip (Module 2/3)</h2>
      <div className="controls-row">
        <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
          {lanes.map((l) => (
            <option key={l.parking_id} value={l.parking_id}>
              {l.parking_id} — {l.parking_name} ({l.zone})
            </option>
          ))}
        </select>
      </div>

      <div className="big-buttons">
        <button className="btn ok-bg" onClick={() => sendState(20, "OPEN")}>
          OPEN — Space Available
        </button>
        <button className="btn warn-bg" onClick={() => sendState(70, "FILLING")}>
          FILLING — Few Spots Left
        </button>
        <button className="btn danger-bg" onClick={() => sendState(95, "FULL")}>
          FULL — No Space
        </button>
        <button className="btn dark-bg" onClick={flagBlocked}>
          BLOCKED — Encroached (Auto-Quarantine)
        </button>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <strong>Paid-Lot Attendant Digital Pass Slip (NMC Tariff Shield)</strong>
        <div className="controls-row" style={{ marginTop: 8 }}>
          <button className={passAmount === 5 ? "btn primary" : "btn"} onClick={() => setPassAmount(5)}>
            ₹5 (2-Wheeler)
          </button>
          <button className={passAmount === 10 ? "btn primary" : "btn"} onClick={() => setPassAmount(10)}>
            ₹10 (4-Wheeler)
          </button>
          <button className="btn primary" onClick={issuePassSlip}>
            Issue Pass Slip &amp; Check-In
          </button>
        </div>
        <div className="rate-shield" style={{ marginTop: 10 }}>
          Today: {passesToday} passes • Your Share: ₹{shareEarned} earned
        </div>
      </div>

      {feedback && <div className="card saved" style={{ marginTop: 12 }}>{feedback}</div>}
    </div>
  );
}
