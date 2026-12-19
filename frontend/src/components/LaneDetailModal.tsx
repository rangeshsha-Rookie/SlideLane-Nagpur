import {
  AlertTriangle,
  Bike,
  Camera,
  Car,
  CheckCircle2,
  Clock,
  Moon,
  Navigation,
  Ruler,
  Share2,
  ShieldCheck,
  Truck,
  X,
} from "lucide-react";
import type { ParkingCandidate } from "../lib/api";
import { cleanNearbyLandmarks, translateLegalStatus, type TranslationSet } from "../lib/i18n";
import StreetViewPhoto from "./StreetViewPhoto";

interface BodyProps {
  bay: ParkingCandidate;
  vehicle: "2W" | "4W";
  t: TranslationSet;
  onParkHere: (bay: ParkingCandidate) => void;
  onReroute?: (bay: ParkingCandidate) => void;
  onDone?: () => void;
}

export function LaneDetailsBody({ bay, vehicle, t, onParkHere, onReroute, onDone }: BodyProps) {
  const widthM = bay.road_width_estimate_m || 7.0;
  const isCompact4W = widthM < 6.5;
  const isVerified = bay.verification_status === "Field_Verified";
  const isPartner = bay.parking_type === "Owner_Authorized_Micro_Lot";
  const readableLandmarks = cleanNearbyLandmarks(bay.nearby_pois, 6) || bay.nearby_pois;

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `SideLane Nagpur: ${bay.parking_name} (${bay.walking_distance_m}m, ${t.tariffSlab2h}). https://www.google.com/maps/dir/?api=1&destination=${bay.entrance_latitude},${bay.entrance_longitude}`
  )}`;

  return (
    <>
      {/* Symmetrical Trust Header (Left: legal/verification pills, Right: Score anchor) */}
      <div className="detail-trust-bar">
        <div className="detail-trust-pills">
          <span className="badge ok">
            <ShieldCheck size={12} /> {translateLegalStatus(bay.legal_status, t)}
          </span>
          <span className={isVerified ? "badge blue" : "badge stale"}>
            <CheckCircle2 size={12} />{" "}
            {isVerified ? t.verifiedBadge : t.remoteScreenedBadge}
          </span>
          {isPartner && <span className="badge teal">{t.partnerBadge}</span>}
        </div>
        <span className="badge ok tabular detail-score-pill">
          {t.scoreLabel} {bay.suitability_score}/100
        </span>
      </div>

      {/* 2-Angle Real Street-View Photos + Evening Lighting Status Pill */}
      <div>
        <div className="row-between" style={{ marginBottom: 6 }}>
          <div className="muted" style={{ fontWeight: 700 }}>
            {t.surveyAnglesTitle}
          </div>
          <span className={bay.lighting_proxy?.includes("Lit") ? "badge ok" : "badge warn"}>
            <Moon size={11} />{" "}
            {bay.lighting_proxy?.includes("Lit") ? t.eveningLitTag : t.eveningCheckTag}
          </span>
        </div>
        <div className="survey-gallery-2">
          <div className="survey-tile" style={{ padding: 5, overflow: "hidden" }}>
            <div style={{ width: "100%", height: 108, borderRadius: 8, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", background: "#E2E8F0" }}>
              <StreetViewPhoto
                path={bay.local_streetview_front}
                alt=""
                style={{ width: "100%", height: 108, objectFit: "cover", borderRadius: 8 }}
                fallback={<Camera size={22} color="var(--brand-blue)" />}
              />
            </div>
            <span>{t.entranceAngle}</span>
          </div>
          <div className="survey-tile" style={{ padding: 5, overflow: "hidden" }}>
            <div style={{ width: "100%", height: 108, borderRadius: 8, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", background: "#E2E8F0" }}>
              <StreetViewPhoto
                path={bay.local_streetview_side}
                alt=""
                style={{ width: "100%", height: 108, objectFit: "cover", borderRadius: 8 }}
                fallback={<Ruler size={22} color="var(--status-emerald)" />}
              />
            </div>
            <span>{t.widthAngleLabel} (~{widthM}m)</span>
          </div>
        </div>
      </div>

      {/* Vehicle Clearance Matrix (2W / Compact 4W / Large SUV) */}
      <div className="clearance-grid-3">
        <div className="clearance-box ok">
          <Bike size={16} />
          <span>{t.vehicleScooterShort}</span>
          <span>✓ {t.clearanceFits}</span>
        </div>
        <div className={`clearance-box ${bay.vehicle_fit === "2W_ONLY" ? "off" : "ok"}`}>
          <Car size={16} />
          <span>{t.vehicleCompactShort}</span>
          <span>{bay.vehicle_fit === "2W_ONLY" ? t.clearanceNo : `✓ ${t.clearanceFits}`}</span>
        </div>
        <div className={`clearance-box ${bay.vehicle_fit === "ALL_4W_SUV" ? "ok" : bay.vehicle_fit === "2W_ONLY" ? "off" : "warn"}`}>
          <Truck size={16} />
          <span>{t.vehicleSuvShort}</span>
          <span>
            {bay.vehicle_fit === "ALL_4W_SUV"
              ? `✓ ${t.clearanceFits}`
              : bay.vehicle_fit === "2W_ONLY"
              ? t.clearanceNo
              : `⚠ ${t.clearanceCheck} ~${widthM}m`}
          </span>
        </div>
      </div>

      {/* Live Capacity Estimate */}
      <div className="card" style={{ background: "var(--surface-subtle)" }}>
        <div className="row-between">
          <span className="muted" style={{ fontWeight: 700 }}>{t.estimatedAvailability}</span>
          <span className="badge ok tabular">{t.scoreLabel} {bay.suitability_score}/100</span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${Math.min(100, Math.max(20, bay.suitability_score))}%`,
              background: "var(--status-emerald)",
            }}
          />
        </div>
        {bay.uses_hourly_prior && bay.hourly_prior_label && (
          <div className="muted" style={{ fontSize: 11.5, color: "#92400E", fontWeight: 600 }}>
            ⏱ {bay.hourly_prior_label}
          </div>
        )}
      </div>

      {/* Symmetrical 3-Tile Specs + Landmark Chips */}
      <div className="detail-spec-grid-3">
        <div className="detail-spec-tile">
          <div className="detail-spec-val tabular">{Math.round(bay.walking_distance_m)}m</div>
          <div className="detail-spec-lbl">{t.entranceWalkLabel}</div>
          <div className="detail-spec-sub tabular">~{bay.walk_back_minutes} {t.minWalkLabel}</div>
        </div>
        <div className="detail-spec-tile">
          <div className="detail-spec-val tabular">~{widthM}m</div>
          <div className="detail-spec-lbl">{t.estimatedWidthLabel}</div>
          <div className="detail-spec-sub">
            {bay.vehicle_fit === "2W_ONLY"
              ? t.fit2wOnly
              : bay.vehicle_fit === "ALL_4W_SUV"
              ? t.fitAll4wSuv
              : t.fitCompact4w}
          </div>
        </div>
        <div className={`detail-spec-tile ${bay.lighting_proxy?.includes("Lit") ? "lit" : "warn"}`}>
          <div className="detail-spec-val">
            {bay.lighting_proxy?.includes("Lit") ? "Lit OK" : "Day Only"}
          </div>
          <div className="detail-spec-lbl">{t.lightingProxyLabel}</div>
          <div className="detail-spec-sub">
            {bay.lighting_proxy?.includes("Lit") ? t.eveningLitTag : t.eveningCheckTag}
          </div>
        </div>
      </div>

      {readableLandmarks && (
        <div className="card" style={{ background: "var(--surface-subtle)", padding: "10px 12px", gap: 6 }}>
          <div className="muted" style={{ fontWeight: 700, fontSize: 12 }}>
            {t.landmarksLabel}
          </div>
          <div className="landmark-chip-row">
            {readableLandmarks
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
              .map((lm) => (
                <span key={lm} className="landmark-chip">
                  {lm}
                </span>
              ))}
          </div>
        </div>
      )}

      {/* Compact 4W / SUV Footprint Guard */}
      {vehicle === "4W" && isCompact4W && (
        <div
          className="card"
          style={{ background: "#FFFBEB", borderColor: "var(--status-amber)" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, color: "#92400E" }}>
            <AlertTriangle size={16} /> {t.compactWarningTitle}
          </div>
          <div className="muted" style={{ color: "#92400E" }}>
            {t.compactWarningBody.replace("{w}", String(widthM))}
          </div>
        </div>
      )}

      {/* Dynamic Flex-Zone Schedule */}
      <div className="card">
        <div className="row-between">
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, fontSize: 13 }}>
            <Clock size={15} /> {t.scheduleTitle}
          </div>
          {bay.active_curb_mode && (
            <span className={bay.active_curb_mode === "LOADING_BAY" ? "badge warn" : "badge blue"}>
              {bay.active_curb_mode.replace(/_/g, " ")}
            </span>
          )}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr 1.5fr", gap: 4, height: 10, borderRadius: 999, overflow: "hidden" }}>
          <div style={{ background: "var(--status-amber)" }} />
          <div style={{ background: "var(--status-emerald)" }} />
          <div style={{ background: "var(--brand-blue)" }} />
        </div>
        {bay.operating_hours_rules && bay.operating_hours_rules.length > 0 ? (
          bay.operating_hours_rules.map((rule, idx) => {
            const isActive = bay.active_window_label === rule.label;
            return (
              <div
                key={`${rule.start_min}-${idx}`}
                className="row-between"
                style={{
                  padding: isActive ? "5px 8px" : "2px 0",
                  borderRadius: 8,
                  background: isActive ? "#ECFDF5" : "transparent",
                  border: isActive ? "1px solid #A7F3D0" : "none",
                }}
              >
                <span className="muted" style={{ color: isActive ? "#065F46" : undefined, fontWeight: isActive ? 700 : 500 }}>
                  • {rule.label}
                </span>
                {isActive && (
                  <span className="badge ok" style={{ flexShrink: 0, fontSize: 10 }}>
                    {t.activeNowTag}
                  </span>
                )}
              </div>
            );
          })
        ) : (
          <>
            <div className="muted">• {t.scheduleMorning}</div>
            <div className="muted">• {t.scheduleDay}</div>
            <div className="muted">• {t.scheduleEvening}</div>
          </>
        )}
      </div>

      {/* Symmetrical Primary + Secondary Actions */}
      <div className="actions-grid-2">
        <a
          className="btn lg primary-blue"
          href={`https://www.google.com/maps/dir/?api=1&destination=${bay.entrance_latitude},${bay.entrance_longitude}&travelmode=driving`}
          target="_blank"
          rel="noreferrer"
        >
          <Navigation size={16} /> {t.navigateEntrance}
        </a>
        <button
          className="btn lg primary-emerald"
          onClick={() => {
            onParkHere(bay);
            onDone?.();
          }}
        >
          <CheckCircle2 size={16} /> {t.parkHere}
        </button>
      </div>

      <div className={onReroute ? "actions-grid-2" : "detail-single-action"}>
        <a className="btn sm" href={whatsappUrl} target="_blank" rel="noreferrer">
          <Share2 size={14} /> {t.shareWhatsappBtn}
        </a>
        {onReroute && (
          <button className="btn sm warn-outline" onClick={() => onReroute(bay)}>
            {t.fullReroute}
          </button>
        )}
      </div>
    </>
  );
}

interface Props {
  bay: ParkingCandidate;
  vehicle: "2W" | "4W";
  t: TranslationSet;
  onClose: () => void;
  onParkHere: (bay: ParkingCandidate) => void;
}

export default function LaneDetailModal({ bay, vehicle, t, onClose, onParkHere }: Props) {
  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="row-between">
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, minWidth: 0 }}>{bay.parking_name}</h3>
          <button className="btn sm" onClick={onClose} aria-label="Close details" style={{ flexShrink: 0 }}>
            <X size={16} />
          </button>
        </div>
        <LaneDetailsBody bay={bay} vehicle={vehicle} t={t} onParkHere={onParkHere} onDone={onClose} />
      </div>
    </div>
  );
}
