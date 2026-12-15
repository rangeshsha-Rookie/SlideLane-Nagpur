import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Hand,
  Minus,
  PauseCircle,
  Plus,
  ShieldCheck,
  Store,
  Ticket,
} from "lucide-react";
import StaffAuthCard, { loadStaffSession } from "../components/StaffAuthCard";
import {
  fetchNearbyParking,
  fetchWatchmanSummary,
  postComplaint,
  postDriverEvent,
  postOccupancyReport,
  type ParkingCandidate,
  type StaffSession,
} from "../lib/api";
import type { TranslationSet } from "../lib/i18n";
import { getOrCreateSessionToken } from "../lib/offlineCache";

interface Props {
  t: TranslationSet;
}

export default function VerifierPage({ t }: Props) {
  const [session, setSession] = useState<StaffSession | null>(() => loadStaffSession());
  const [mode, setMode] = useState<"shopkeeper" | "watchman">("shopkeeper");
  const [lanes, setLanes] = useState<ParkingCandidate[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [feedback, setFeedback] = useState<string>("");
  const [passAmount, setPassAmount] = useState<number>(10);
  const [occupiedCount, setOccupiedCount] = useState<number>(8);
  const capacity = 15;
  const [passesToday, setPassesToday] = useState<number>(0);
  const [totalRevenue, setTotalRevenue] = useState<number>(0);
  const [shareEarned, setShareEarned] = useState<number>(0);

  const syncWatchmanStats = (parkingId?: string) => {
    fetchWatchmanSummary(parkingId || undefined)
      .then((s) => {
        setPassesToday(s.total_passes_issued);
        setTotalRevenue(s.total_revenue_inr);
        setShareEarned(s.watchman_share_inr);
        setOccupiedCount(Math.min(capacity, 4 + s.net_active_delta));
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchNearbyParking(21.1436, 79.0835, "2W", 1000)
      .then((d) => {
        setLanes(d.results);
        if (d.results.length) {
          setSelectedId(d.results[0].parking_id);
          syncWatchmanStats(d.results[0].parking_id);
        }
      })
      .catch(() => setFeedback("Backend offline — start FastAPI on :8000"));
  }, []);

  useEffect(() => {
    if (selectedId) syncWatchmanStats(selectedId);
  }, [selectedId]);

  const selectedLane = lanes.find((l) => l.parking_id === selectedId);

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
      syncWatchmanStats(selectedId);
      setFeedback(`Issued digital ₹${passAmount} pass & synced CHECK_IN to driver maps on ${selectedId}.`);
    } catch (e) {
      setFeedback(String(e));
    }
  };

  const exitVehicle = async () => {
    if (!selectedId) return;
    try {
      await postDriverEvent({
        parking_id: selectedId,
        event_type: "CHECK_OUT",
        vehicle_type: passAmount <= 5 ? "2W" : "4W",
        session_token: `exit-${Date.now()}`,
      });
      syncWatchmanStats(selectedId);
      setFeedback(`Logged -1 Vehicle Exit on ${selectedId}.`);
    } catch (e) {
      setFeedback(String(e));
    }
  };

  return (
    <div className="verifier-container">
      {/* Shopkeeper / Watchman Sign In & Partner Sign Up */}
      <StaffAuthCard session={session} onSessionChange={setSession} allowPartnerSignup={true} />

      {/* Mode Switcher */}
      <div className="actions-grid-2">
        <button
          className={mode === "shopkeeper" ? "btn lg primary-blue" : "btn lg"}
          onClick={() => setMode("shopkeeper")}
        >
          <Store size={17} /> {t.shopkeeperMode}
        </button>
        <button
          className={mode === "watchman" ? "btn lg primary-blue" : "btn lg"}
          onClick={() => setMode("watchman")}
        >
          <Ticket size={17} /> {t.watchmanMode}
        </button>
      </div>

      {/* Lane Selector Card */}
      <div className="card">
        <div className="row-between">
          <span className="muted" style={{ fontWeight: 700 }}>
            Assigned Side-Lane / Compound
          </span>
          <span className="badge ok">
            <ShieldCheck size={12} /> Landmark Partner
          </span>
        </div>
        <select
          aria-label="Select assigned lane"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          {lanes.map((l) => (
            <option key={l.parking_id} value={l.parking_id}>
              {l.parking_id} — {l.parking_name} ({l.zone})
            </option>
          ))}
        </select>
        {selectedLane && (
          <div className="muted">
            Zone: <strong>{selectedLane.zone}</strong> • Your shop name appears as landmark on driver cards
          </div>
        )}
      </div>

      {mode === "shopkeeper" ? (
        <div className="card">
          <div className="row-between">
            <h3 style={{ margin: 0, fontSize: 16 }}>2-Second Overflow Brake</h3>
            <span className="badge ok">Auto-syncing</span>
          </div>
          <div className="overflow-brake-grid">
            <button className="brake-btn ok" onClick={() => sendState(20, "OPEN")}>
              <CheckCircle2 size={20} /> OPEN — Space Available
            </button>
            <button className="brake-btn warn" onClick={() => sendState(70, "FILLING")}>
              <AlertTriangle size={20} /> FILLING — Few Spots Left
            </button>
            <button className="brake-btn danger" onClick={() => sendState(95, "FULL")}>
              <Hand size={20} /> FULL — Stop Sending
            </button>
            <button className="brake-btn blocked" onClick={flagBlocked}>
              <PauseCircle size={20} /> BLOCKED — Pause 2 Hrs
            </button>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="row-between">
            <h3 style={{ margin: 0, fontSize: 16 }}>Track-B Watchman Digital Pass</h3>
            <span className="badge teal">Owner Approved (6–10 PM)</span>
          </div>

          {/* Live Occupancy Bar */}
          <div className="card" style={{ background: "var(--surface-subtle)" }}>
            <div className="row-between">
              <strong className="tabular" style={{ fontSize: 20 }}>
                {occupiedCount} / {capacity} Occupied
              </strong>
              <span className="badge ok tabular">{capacity - occupiedCount} Free</span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${Math.round((occupiedCount / capacity) * 100)}%`,
                  background:
                    occupiedCount / capacity >= 0.85
                      ? "var(--status-crimson)"
                      : "var(--status-emerald)",
                }}
              />
            </div>
          </div>

          <div className="actions-grid-2">
            <button
              className={passAmount === 5 ? "btn primary-blue" : "btn"}
              onClick={() => setPassAmount(5)}
            >
              ₹5 (2-Wheeler)
            </button>
            <button
              className={passAmount === 10 ? "btn primary-blue" : "btn"}
              onClick={() => setPassAmount(10)}
            >
              ₹10 (4-Wheeler)
            </button>
          </div>

          <div className="overflow-brake-grid">
            <button className="brake-btn ok" onClick={issuePassSlip}>
              <Plus size={20} /> +1 Issue ₹{passAmount} Pass
            </button>
            <button
              className="brake-btn"
              style={{ background: "var(--ink-primary)" }}
              onClick={exitVehicle}
            >
              <Minus size={20} /> -1 Vehicle Exit
            </button>
          </div>

          <div className="ticket-stub">
            <div>
              <div className="mono-id" style={{ color: "var(--ink-primary)" }}>
                Pass #{100 + passesToday} • {new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} IST
              </div>
              <div className="muted">
                {passAmount <= 5 ? "2W Scooter / Motorcycle" : "Compact 4W / 2W"} • Official NMC Tariff
              </div>
            </div>
            <span className="badge ok tabular">₹{passAmount} PAID</span>
          </div>

          <div className="rate-shield-box">
            <div className="row-between" style={{ flexWrap: "wrap", gap: 6 }}>
              <strong className="tabular">Total Passes (Live DB): {passesToday}</strong>
              <strong className="tabular">Total Collected: ₹{totalRevenue}</strong>
              <strong className="tabular">Watchman Share (50%): ₹{shareEarned}</strong>
            </div>
            <div className="muted" style={{ marginTop: 4, color: "#92400E" }}>
              Every +1 Pass posts a real-time CHECK_IN event (120m TTL) and updates live occupancy on driver maps.
            </div>
          </div>
        </div>
      )}

      {feedback && (
        <div className="card saved-card">
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13 }}>
            <CheckCircle2 size={16} /> {feedback}
          </div>
        </div>
      )}
    </div>
  );
}
