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
import { postComplaint, postGateBlockAlert, type ParkingCandidate } from "../lib/api";
import type { TranslationSet } from "../lib/i18n";
import { getOrCreateSessionToken, type SavedSpotPin } from "../lib/offlineCache";

interface Props {
  pin: SavedSpotPin;
  nowMs: number;
  nextBest?: ParkingCandidate;
  t: TranslationSet;
  onLeaveSpot: () => void;
  onReroute: (bay: ParkingCandidate) => void;
  onExtendOnce?: () => void;
  onGateFreeze?: () => void;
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
  onExtendOnce,
  onGateFreeze,
}: Props) {
  const [searchTime, setSearchTime] = useState<string>("");
  const [issueStatus, setIssueStatus] = useState<string>("");
  const [gateAlertMsg, setGateAlertMsg] = useState<string>("");

  const remainingMs = Math.max(0, pin.expires_at_ms - nowMs);
  const totalMin = pin.duration_min || 120;
  const isExpress = totalMin <= 15 || pin.curb_mode === "EXPRESS_15M";
  const elapsedMin = Math.min(totalMin, Math.max(0, Math.floor((nowMs - pin.parked_at_ms) / 60000)));
  const slabAlert = elapsedMin >= (isExpress ? 12 : 105);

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
        (res.quarantined ? t.issueQuarantinedOnline : t.issueLoggedOnline).replace("{label}", label)
      );
    } catch {
      setIssueStatus(t.issueLoggedOffline.replace("{label}", label));
    }
  };

  return (
    <div className={slabAlert ? "card alert-card" : "card saved-card"}>
      <div className="row-between">
        <div style={{ minWidth: 0 }}>
          <span className="badge ok">
            <CheckCircle2 size={12} /> {t.activeCheckIn}
          </span>
          <h3 style={{ margin: "6px 0 0", fontSize: 16 }}>{pin.parking_name}</h3>
        </div>
        <span className="badge blue" style={{ flexShrink: 0 }}>{pin.vehicle}</span>
      </div>

      {/* Adaptive 2-Hr Slab / 15-Min Express Countdown */}
      <div className="card" style={{ padding: 10 }}>
        <div className="row-between">
          <span className="muted" style={{ fontWeight: 700 }}>
            {isExpress ? t.expressTimerTitle : t.slabTimerTitle}
          </span>
          <span className="muted tabular">{elapsedMin} / {totalMin} {t.minAbbr}</span>
        </div>
        <div className="timer-readout tabular">{formatCountdown(remainingMs)} {t.leftLabel}</div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${Math.min(100, Math.round((elapsedMin / totalMin) * 100))}%`,
              background: slabAlert ? "var(--status-crimson)" : isExpress ? "var(--status-amber)" : "var(--status-emerald)",
            }}
          />
        </div>
        <div className="muted">
          {pin.gate_frozen
            ? "⏸️ Overstay timer frozen — 5-min Gate-Block Alert active"
            : slabAlert
            ? isExpress
              ? t.expressAlertNow
              : t.slabAlertNow
            : isExpress
            ? t.expressAlertSoon
            : t.slabAlertSoon}
        </div>
        {!pin.extended_once && !pin.gate_frozen && onExtendOnce && (
          <button
            type="button"
            className="btn sm"
            style={{ marginTop: 6, width: "100%" }}
            onClick={onExtendOnce}
          >
            +30m Express Extend (Once)
          </button>
        )}
      </div>

      {/* Official NMC Rate Shield + 1-Tap Geo-Stamped Proof */}
      <div className="rate-shield-box">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, fontWeight: 800, fontSize: 13 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <ShieldCheck size={16} /> {t.rateShieldTitle}
          </span>
          <button
            type="button"
            className="btn sm"
            style={{ padding: "2px 8px", minHeight: 24, fontSize: 11 }}
            onClick={() => {
              const proof = {
                app: "SideLane Nagpur",
                parking_id: pin.parking_id,
                parking_name: pin.parking_name,
                vehicle: pin.vehicle,
                coords: { lat: pin.lat, lon: pin.lon },
                checked_in_ist: new Date(pin.parked_at_ms).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
                nmc_rate_shield: t.rateShieldBody,
                legal_notice: "Self-Park License (No Key Handover) • IT Act Sec 79 Intermediary • ICA Sec 148/151",
              };
              const blob = new Blob([JSON.stringify(proof, null, 2)], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `sidelane-proof-${pin.parking_id.toLowerCase()}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            Export Proof
          </button>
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

      {/* Quick Reroute & Zero-PII Scan.Alert.Move Gate-Block Shield */}
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {nextBest && (
          <button
            className="btn warn-outline"
            style={{ width: "100%", justifyContent: "space-between" }}
            onClick={() => onReroute(nextBest)}
          >
            <span style={{ textAlign: "left" }}>
              <strong>Spot Still Occupied / Blocked?</strong> → {nextBest.parking_name} ({nextBest.walking_distance_m}m)
            </span>
            <Navigation size={15} />
          </button>
        )}
        <button
          type="button"
          className="btn sm danger-outline"
          style={{ width: "100%", justifyContent: "space-between" }}
          onClick={async () => {
            const bayCode = `#${pin.parking_id.slice(-4)}`;
            try {
              await postGateBlockAlert({ parking_id: pin.parking_id, bay_code: bayCode });
            } catch {
              // offline safe
            }
            onGateFreeze?.();
            setGateAlertMsg(`Scan.Alert.Move sent for ${bayCode} (5-min grace chime + timer frozen)`);
          }}
        >
          <span>🚨 Gate / Exit Blocked? Send 5-Min Alert (#{pin.parking_id.slice(-4)})</span>
        </button>
        {gateAlertMsg && (
          <div className="muted" style={{ color: "#991B1B", fontWeight: 700 }}>{gateAlertMsg}</div>
        )}
      </div>

      {/* Search-Time Feedback */}
      <div>
        <div className="muted" style={{ fontWeight: 700, marginBottom: 6 }}>
          {t.searchTimeQuestion}
        </div>
        <div className="chips-scroll">
          {[
            { val: "< 2 min", label: `< 2 ${t.minAbbr}` },
            { val: "2-5 min", label: `2-5 ${t.minAbbr}` },
            { val: "> 5 min", label: `> 5 ${t.minAbbr}` },
          ].map((opt) => (
            <button
              key={opt.val}
              className={searchTime === opt.val ? "chip active-blue" : "chip"}
              onClick={() => setSearchTime(opt.val)}
            >
              {opt.label}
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
            onClick={() => submitIssue("Overcharging", t.issueOvercharging)}
          >
            <AlertTriangle size={14} /> {t.issueOvercharging}
          </button>
          <button
            className="btn sm warn-outline"
            onClick={() => submitIssue("Blocked_Encroached", t.issueBlocked)}
          >
            <MapPin size={14} /> {t.issueBlocked}
          </button>
          <button
            className="btn sm"
            onClick={() => submitIssue("Unsafe_Dark", t.issueDark)}
          >
            <Moon size={14} /> {t.issueDark}
          </button>
          <button
            className="btn sm"
            onClick={() => submitIssue("Signage_Conflict", t.issueSignage)}
          >
            <Signpost size={14} /> {t.issueSignage}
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
