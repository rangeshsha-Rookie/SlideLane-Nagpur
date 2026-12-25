import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Lock,
  Minus,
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

type BrakeState = "OPEN" | "FILLING" | "FULL" | "BLOCKED";

export default function VerifierPage({ t }: Props) {
  const [session, setSession] = useState<StaffSession | null>(() => loadStaffSession());
  const [mode, setMode] = useState<"shopkeeper" | "watchman">("shopkeeper");
  const [lanes, setLanes] = useState<ParkingCandidate[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [activeBrake, setActiveBrake] = useState<BrakeState>("OPEN");
  const [feedback, setFeedback] = useState<string>("");
  const [passAmount, setPassAmount] = useState<number>(10);
  const [occupiedCount, setOccupiedCount] = useState<number>(8);
  const capacity = 15;
  const [passesToday, setPassesToday] = useState<number>(0);
  const [totalRevenue, setTotalRevenue] = useState<number>(0);
  const [shareEarned, setShareEarned] = useState<number>(0);

  const urlParams = new URLSearchParams(window.location.search);
  const preBay = (urlParams.get("bay") || "").trim();
  const preHub = (urlParams.get("hub") || "").trim();
  const hubCoord =
    preHub === "ZONE-DHA"
      ? { lat: 21.1408, lon: 79.063 }
      : preHub === "ZONE-SAD"
      ? { lat: 21.1586, lon: 79.0808 }
      : { lat: 21.1436, lon: 79.0835 };

  const syncWatchmanStats = (parkingId?: string) => {
    fetchWatchmanSummary(parkingId || undefined)
      .then((s) => {
        setPassesToday(s.total_passes_issued);
        setTotalRevenue(s.total_revenue_inr);
        setShareEarned(s.watchman_share_inr);
        setOccupiedCount(Math.min(capacity, Math.max(0, 4 + s.net_active_delta)));
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchNearbyParking(hubCoord.lat, hubCoord.lon, "2W", 1200)
      .then((d) => {
        setLanes(d.results);
        if (d.results.length) {
          const matched = preBay
            ? d.results.find((r) => r.parking_id.toUpperCase() === preBay.toUpperCase())
            : undefined;
          const initialId = matched ? matched.parking_id : d.results[0].parking_id;
          setSelectedId(initialId);
          syncWatchmanStats(initialId);
        }
      })
      .catch(() => setFeedback("Backend offline — start FastAPI on :8000"));
  }, []);

  useEffect(() => {
    if (session?.role === "shopkeeper") setMode("shopkeeper");
    else if (session?.role === "watchman") setMode("watchman");
  }, [session?.role]);

  useEffect(() => {
    if (selectedId) syncWatchmanStats(selectedId);
  }, [selectedId]);

  const role = session?.role;
  const isShopkeeperOnly = role === "shopkeeper";
  const isWatchmanOnly = role === "watchman";
  const canSwitchModes = !isShopkeeperOnly && !isWatchmanOnly;

  const selectedLane = lanes.find((l) => l.parking_id === selectedId);

  useEffect(() => {
    if (!selectedLane) return;
    const st = selectedLane.occupancy_state;
    if (st === "FULL") setActiveBrake("FULL");
    else if (st === "FILLING") setActiveBrake("FILLING");
    else setActiveBrake("OPEN");
  }, [selectedId, selectedLane?.occupancy_state]);

  const sendState = async (pct: number, label: BrakeState) => {
    setActiveBrake(label);
    if (!selectedId) return;
    try {
      const res = await postOccupancyReport({
        parking_id: selectedId,
        reported_pct: pct,
        reporter_role: "shopkeeper",
        session_token: `${getOrCreateSessionToken()}-${Date.now()}`,
      });
      setLanes((prev) =>
        prev.map((l) =>
          l.parking_id === selectedId
            ? { ...l, occupancy_state: res.state, occupancy_pct: res.occupancy_pct }
            : l
        )
      );
      setFeedback(`Updated ${selectedId} → ${label} (${res.state}, ${res.occupancy_pct}%)`);
    } catch (e) {
      setFeedback(String(e));
    }
  };

  const flagBlocked = async () => {
    setActiveBrake("BLOCKED");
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
          ? `Lane ${selectedId} auto-quarantined for 120m (hidden from drivers).`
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
      setFeedback(`Issued digital ₹${passAmount} pass on ${selectedId}.`);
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

  const renderTileParts = (full: string) => {
    const parts = full.split("—");
    return {
      head: (parts[0] || full).trim(),
      sub: (parts[1] || "").trim(),
    };
  };

  return (
    <div className="verifier-container" style={{ gap: 14 }}>
      {/* Top 3-KPI Earnings & Live Pass Strip (shown for Watchman & Verifier/Admin/Demo; hidden for Track-A Shopkeeper) */}
      {!isShopkeeperOnly && (
        <div className="verifier-kpi-strip">
          <div className="verifier-kpi-card">
            <span className="verifier-kpi-label">{t.passesIssuedShort}</span>
            <span className="verifier-kpi-num tabular">{passesToday}</span>
          </div>
          <div className="verifier-kpi-card">
            <span className="verifier-kpi-label">{t.collectedShort} ₹</span>
            <span className="verifier-kpi-num tabular">₹{totalRevenue}</span>
          </div>
          <div className="verifier-kpi-card teal-highlight">
            <span className="verifier-kpi-label">{t.share50Short}</span>
            <span className="verifier-kpi-num tabular">₹{shareEarned}</span>
          </div>
        </div>
      )}

      {/* Compact Collapsible Partner Auth Bar */}
      <StaffAuthCard
        session={session}
        onSessionChange={setSession}
        allowPartnerSignup={true}
        compactWhenSignedIn={true}
        t={t}
      />

      {/* Lane Selector Card + Quick Pills */}
      <div className="card" style={{ borderRadius: 14, padding: 14, gap: 10 }}>
        <div className="row-between">
          <span className="muted" style={{ fontWeight: 700 }}>
            {t.assignedLaneLabel}
          </span>
          <span className="badge ok">
            <ShieldCheck size={12} /> {t.landmarkPartnerBadge}
          </span>
        </div>
        <select
          aria-label="Select assigned lane"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          style={{ width: "100%", color: "var(--ink-primary)", background: "var(--surface-subtle)", borderRadius: 10 }}
        >
          {lanes.length === 0 ? (
            <option value="">SL-CAND-001 — Sitabuldi Side-Lane (ZONE-SIT)</option>
          ) : (
            lanes.map((l) => (
              <option key={l.parking_id} value={l.parking_id}>
                {l.parking_id} — {l.parking_name} ({l.zone})
              </option>
            ))
          )}
        </select>
        {lanes.length > 0 && (
          <div className="chips-scroll">
            {lanes.slice(0, 4).map((l) => (
              <button
                key={l.parking_id}
                type="button"
                className={selectedId === l.parking_id ? "chip active-blue" : "chip"}
                onClick={() => setSelectedId(l.parking_id)}
              >
                {l.parking_id} · {l.parking_name.split(" (")[0]}
              </button>
            ))}
          </div>
        )}
        {selectedLane && (
          <div className="muted">
            {t.zoneScopeLabel}: <strong>{selectedLane.zone}</strong> • {t.landmarkPartnerHint}
          </div>
        )}
      </div>

      {/* Mode Switcher Segmented Control (only for Verifier/Admin or Signed-Out Demo; role-scoped when Shopkeeper/Watchman signs in) */}
      {!session ? (
        <div className="card" style={{ borderRadius: 14, padding: 16, gap: 8, background: "#FFFBEB", borderColor: "var(--status-amber)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, fontSize: 15, color: "#92400E" }}>
            <Lock size={16} /> Partner Sign-In Required
          </div>
          <div className="muted" style={{ color: "#92400E" }}>
            Only authorized shopkeepers, watchmen, or verifiers can toggle lane status or issue digital passes. Sign in above to unlock controls for {selectedId || "your assigned lane"}.
          </div>
        </div>
      ) : (
        <>
          {canSwitchModes && (
        <div className="segmented-pill-bar">
          <button
            type="button"
            className={`segmented-pill-btn ${mode === "shopkeeper" ? "active" : ""}`}
            onClick={() => setMode("shopkeeper")}
          >
            <Store size={14} /> <span>{t.shopkeeperMode}</span>
          </button>
          <button
            type="button"
            className={`segmented-pill-btn ${mode === "watchman" ? "active" : ""}`}
            onClick={() => setMode("watchman")}
          >
            <Ticket size={14} /> <span>{t.watchmanMode}</span>
          </button>
        </div>
      )}

      {mode === "shopkeeper" ? (
        <div className="card" style={{ borderRadius: 14, padding: 14, gap: 12 }}>
          <div className="row-between">
            <div>
              <h3 style={{ margin: 0, fontSize: 16 }}>{t.overflowBrakeTitle}</h3>
              <div className="muted" style={{ marginTop: 2 }}>{t.tapStatusHint}</div>
            </div>
            <span className={activeBrake === "OPEN" ? "badge ok" : activeBrake === "FILLING" ? "badge warn" : "badge danger"}>
              {activeBrake}
            </span>
          </div>

          <div className="brake-tile-grid">
            {(
              [
                ["OPEN", t.brakeOpen, "#059669", "active-ok", () => sendState(20, "OPEN")],
                ["FILLING", t.brakeFilling, "#D97706", "active-warn", () => sendState(70, "FILLING")],
                ["FULL", t.brakeFull, "#DC2626", "active-danger", () => sendState(95, "FULL")],
                ["BLOCKED", t.brakeBlocked, "#475569", "active-blocked", () => flagBlocked()],
              ] as const
            ).map(([key, label, dotColor, activeCls, handler]) => {
              const { head, sub } = renderTileParts(label);
              const isSelected = activeBrake === key;
              return (
                <button
                  key={key}
                  type="button"
                  className={`brake-tile ${isSelected ? activeCls : ""}`}
                  onClick={handler}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, fontSize: 14, color: "var(--ink-primary)" }}>
                    <span className="brake-dot" style={{ background: dotColor }} />
                    {head}
                  </div>
                  {sub && (
                    <span className="muted" style={{ fontSize: 11.5 }}>{sub}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="card" style={{ borderRadius: 14, padding: 14, gap: 12 }}>
          <div className="row-between" style={{ flexWrap: "wrap", gap: 6 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16 }}>{t.watchmanPassTitle}</h3>
              <div className="tabular" style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-secondary)", marginTop: 2 }}>
                {occupiedCount} / {capacity} {t.occupiedWord} • {Math.max(0, capacity - occupiedCount)} {t.freeWord}
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <span className="badge" style={{ background: "var(--shield-gold)", color: "var(--ink-primary)", borderColor: "#EAB308" }}>
                <ShieldCheck size={11} /> NMC Rate
              </span>
              <span className="badge teal">Track-B</span>
            </div>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${Math.min(100, Math.round((occupiedCount / capacity) * 100))}%`,
                background:
                  occupiedCount / capacity >= 0.85
                    ? "var(--status-crimson)"
                    : "var(--status-emerald)",
              }}
            />
          </div>

          <div className="segmented-pill-bar">
            <button
              type="button"
              className={`segmented-pill-btn ${passAmount === 5 ? "active" : ""}`}
              onClick={() => setPassAmount(5)}
            >
              {t.wheeler2Btn}
            </button>
            <button
              type="button"
              className={`segmented-pill-btn ${passAmount === 10 ? "active" : ""}`}
              onClick={() => setPassAmount(10)}
            >
              {t.wheeler4Btn}
            </button>
          </div>

          <div className="actions-grid-2">
            <button type="button" className="btn lg primary-blue" onClick={issuePassSlip}>
              <Plus size={18} /> {t.issuePassPrefix} ₹{passAmount} {t.passWord}
            </button>
            <button type="button" className="btn lg" onClick={exitVehicle}>
              <Minus size={18} /> {t.vehicleExitBtn}
            </button>
          </div>

          <div className="ticket-stub">
            <div>
              <div className="mono-id" style={{ color: "var(--ink-primary)" }}>
                {t.passWord} #{100 + passesToday} • {new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} IST
              </div>
              <div className="muted">
                {passAmount <= 5 ? t.wheeler2Btn : t.wheeler4Btn} • {t.rateShieldTitle}
              </div>
            </div>
            <span className="badge ok tabular">₹{passAmount} PAID</span>
          </div>

          <div className="muted" style={{ fontSize: 11.5 }}>
            {t.watchmanSyncHint}
          </div>
        </div>
      )}
        </>
      )}

      {feedback && (
        <div className="card saved-card" style={{ borderRadius: 12, padding: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13 }}>
            <CheckCircle2 size={16} /> {feedback}
          </div>
        </div>
      )}
    </div>
  );
}
