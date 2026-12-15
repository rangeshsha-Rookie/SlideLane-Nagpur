import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  LogOut,
  MapPin,
  Moon,
  Navigation,
  ShieldCheck,
  Signpost,
} from "lucide-react";
import { postComplaint, type ParkingCandidate } from "../lib/api";
import type { TranslationSet } from "../lib/i18n";
import { getOrCreateSessionToken, type SavedSpotPin } from "../lib/offlineCache";

interface Props {
  pin: SavedSpotPin;
  nowMs: number;
  nextBest?: ParkingCandidate;
  t: TranslationSet;
  onLeaveSpot: () => void;
  onReroute: (bay: ParkingCandidate) => void;
}

function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function ActiveParkedView({
  pin,
  nowMs,
  nextBest,
  t,
  onLeaveSpot,
  onReroute,
}: Props) {
  const [searchTime, setSearchTime] = useState<string>("");
  const [issueStatus, setIssueStatus] = useState<string>("");

  const remainingMs = Math.max(0, pin.expires_at_ms - nowMs);
  const elapsedMin = Math.floor((nowMs - pin.parked_at_ms) / 60000);
  const slabAlert = elapsedMin >= 105;

  const submitIssue = async (
    category: "Overcharging" | "Blocked_Encroached" | "Unsafe_Dark" | "Signage_Conflict",
    label: string
  ) => {
    try {
      const res = await postComplaint({
        parking_id: pin.parking_id,
        category,
        reporter_role: "driver",
        session_token: getOrCreateSessionToken(),
        note: `Driver issue report (${label})${searchTime ? ` | Search time: ${searchTime}` : ""}`,
      });
      setIssueStatus(
        res.quarantined
          ? `${label} logged — lane auto-quarantined for 2h.`
          : `${label} logged — thank you for keeping SideLane accurate.`
      );
    } catch {
      setIssueStatus(`${label} saved locally (offline).`);
    }
  };

  return (
    <div className={slabAlert ? "card alert-card" : "card saved-card"}>
      <div className="row-between">
        <div>
          <span className="badge ok">
            <CheckCircle2 size={12} /> {t.activeCheckIn}
          </span>
          <h3 style={{ margin: "6px 0 0", fontSize: 16 }}>{pin.parking_name}</h3>
        </div>
        <span className="badge blue">{pin.vehicle}</span>
      </div>

      {/* 2-Hr Slab Countdown */}
      <div className="card" style={{ padding: 10 }}>
        <div className="row-between">
          <span className="muted" style={{ fontWeight: 700 }}>
            2-Hr NMC Slab Timer
          </span>
          <span className="muted tabular">{elapsedMin} / 120 min</span>
        </div>
        <div className="timer-readout tabular">{formatCountdown(remainingMs)} left</div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${Math.min(100, Math.round((elapsedMin / 120) * 100))}%`,
              background: slabAlert ? "var(--status-crimson)" : "var(--status-emerald)",
            }}
          />
        </div>
        <div className="muted">
          {slabAlert
            ? "Alert: Approaching 2-hr ₹10 slab escalation!"
            : "Alerts at 1h 45m before next ₹10 slab"}
        </div>
      </div>

      {/* Official NMC Rate Shield */}
      <div className="rate-shield-box">
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, fontSize: 13 }}>
          <ShieldCheck size={16} /> {t.rateShieldTitle}
        </div>
        <div style={{ fontSize: 12, fontWeight: 700 }}>{t.rateShieldBody}</div>
      </div>

      {/* Walk-Back & Leave */}
      <div className="actions-grid-2">
        <a
          className="btn"
          href={`https://www.google.com/maps/dir/?api=1&destination=${pin.lat},${pin.lon}&travelmode=walking`}
          target="_blank"
          rel="noreferrer"
        >
          <Compass size={15} /> {t.walkBackCompass}
        </a>
        <button className="btn dark-solid" onClick={onLeaveSpot}>
          <LogOut size={15} /> {t.leaveSpot}
        </button>
      </div>

      {/* Quick Reroute to #2 if couldn't park */}
      {nextBest && (
        <button
          className="btn warn-outline"
          style={{ width: "100%", justifyContent: "space-between" }}
          onClick={() => onReroute(nextBest)}
        >
          <span style={{ textAlign: "left" }}>
            <strong>Full or Blocked?</strong> → {nextBest.parking_name} ({nextBest.walking_distance_m}m)
          </span>
          <Navigation size={15} />
        </button>
      )}

      {/* Search-Time Feedback */}
      <div>
        <div className="muted" style={{ fontWeight: 700, marginBottom: 6 }}>
          {t.searchTimeQuestion}
        </div>
        <div className="chips-scroll">
          {["< 2 min", "2-5 min", "> 5 min"].map((opt) => (
            <button
              key={opt}
              className={searchTime === opt ? "chip active-blue" : "chip"}
              onClick={() => setSearchTime(opt)}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* 2x2 Issue Reporting Grid */}
      <div>
        <div className="muted" style={{ fontWeight: 700, marginBottom: 6 }}>
          {t.reportIssueTitle}
        </div>
        <div className="actions-grid-2">
          <button
            className="btn sm danger-outline"
            onClick={() => submitIssue("Overcharging", "Unauthorized Fee")}
          >
            <AlertTriangle size={14} /> Unauthorized Fee
          </button>
          <button
            className="btn sm warn-outline"
            onClick={() => submitIssue("Blocked_Encroached", "Blocked / Encroached")}
          >
            <MapPin size={14} /> Blocked / Full
          </button>
          <button
            className="btn sm"
            onClick={() => submitIssue("Unsafe_Dark", "Unsafe / Dark")}
          >
            <Moon size={14} /> Unsafe / Dark
          </button>
          <button
            className="btn sm"
            onClick={() => submitIssue("Signage_Conflict", "Wrong Signage")}
          >
            <Signpost size={14} /> Wrong Signage
          </button>
        </div>
        {issueStatus && (
          <div className="muted" style={{ marginTop: 6, color: "#065F46", fontWeight: 700 }}>
            {issueStatus}
          </div>
        )}
      </div>
    </div>
  );
}
