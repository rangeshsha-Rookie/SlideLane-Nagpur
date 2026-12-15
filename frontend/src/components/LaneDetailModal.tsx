import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Moon,
  Navigation,
  Ruler,
  Share2,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  API_BASE,
  type ParkingCandidate,
} from "../lib/api";
import type { TranslationSet } from "../lib/i18n";

interface Props {
  bay: ParkingCandidate;
  vehicle: "2W" | "4W";
  t: TranslationSet;
  onClose: () => void;
  onParkHere: (bay: ParkingCandidate) => void;
}

export default function LaneDetailModal({ bay, vehicle, t, onClose, onParkHere }: Props) {
  const widthM = bay.road_width_estimate_m || 7.0;
  const isCompact4W = widthM < 6.5;
  const isVerified = bay.verification_status === "Field_Verified";
  const isPartner = bay.parking_type === "Owner_Authorized_Micro_Lot";

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `SideLane Nagpur: Legal parking at ${bay.parking_name} (${bay.walking_distance_m}m walk, ₹5/2h). Entrance: https://www.google.com/maps/dir/?api=1&destination=${bay.entrance_latitude},${bay.entrance_longitude}`
  )}`;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="row-between">
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>{bay.parking_name}</h3>
          <button className="btn sm" onClick={onClose} aria-label="Close details">
            <X size={16} />
          </button>
        </div>

        {/* Trust & Legal Provenance Badges */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          <span className="badge ok">
            <ShieldCheck size={12} /> {bay.legal_status.replace(/_/g, " ")}
          </span>
          <span className={isVerified ? "badge blue" : "badge stale"}>
            <CheckCircle2 size={12} />{" "}
            {isVerified ? t.verifiedBadge : t.remoteScreenedBadge}
          </span>
          {isPartner && <span className="badge teal">{t.partnerBadge}</span>}
          <span className="badge ok">Score {bay.suitability_score}/100</span>
        </div>

        {/* 3-Angle Field Survey Gallery */}
        <div>
          <div className="muted" style={{ fontWeight: 700, marginBottom: 6 }}>
            Field Survey Angles (Entrance • Side View • Lighting)
          </div>
          <div className="survey-gallery-3">
            <div className="survey-tile" style={{ padding: 4, overflow: "hidden" }}>
              {bay.local_streetview_front ? (
                <img
                  src={`${API_BASE}/${bay.local_streetview_front}`}
                  alt={`${bay.parking_name} entrance`}
                  style={{ width: "100%", height: 76, objectFit: "cover", borderRadius: 6 }}
                />
              ) : (
                <Camera size={16} color="var(--brand-blue)" />
              )}
              <span>Entrance</span>
            </div>
            <div className="survey-tile" style={{ padding: 4, overflow: "hidden" }}>
              {bay.local_streetview_side ? (
                <img
                  src={`${API_BASE}/${bay.local_streetview_side}`}
                  alt={`${bay.parking_name} side view`}
                  style={{ width: "100%", height: 76, objectFit: "cover", borderRadius: 6 }}
                />
              ) : (
                <Ruler size={16} color="var(--status-emerald)" />
              )}
              <span>Width (~{widthM}m)</span>
            </div>
            <div className="survey-tile" style={{ justifyContent: "center" }}>
              <Moon size={18} color="var(--status-amber)" />
              <span>Evening Light</span>
              <span className="mono-id">{bay.lighting_proxy === "Street_Lit_Verified" ? "Lit OK" : "Check"}</span>
            </div>
          </div>
        </div>

        {/* Live Capacity Estimate */}
        <div className="card" style={{ background: "var(--surface-subtle)" }}>
          <div className="row-between">
            <span className="muted" style={{ fontWeight: 700 }}>Estimated Availability</span>
            <span className="badge ok tabular">Score {bay.suitability_score}/100</span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${Math.min(100, Math.max(25, bay.suitability_score))}%`,
                background: "var(--status-emerald)",
              }}
            />
          </div>
        </div>

        {/* Entrance & Physical Specs */}
        <div className="card" style={{ background: "var(--surface-subtle)" }}>
          <div className="row-between">
            <span className="muted">Entrance Walk</span>
            <strong className="tabular">
              {bay.walking_distance_m}m (~{bay.walk_back_minutes} min walk)
            </strong>
          </div>
          <div className="row-between">
            <span className="muted">Estimated Usable Width</span>
            <strong className="tabular">~{widthM}m</strong>
          </div>
          <div className="row-between">
            <span className="muted">Lighting Proxy</span>
            <strong>{bay.lighting_proxy || "Daytime Screened"}</strong>
          </div>
          {bay.nearby_pois && (
            <div className="muted">
              <strong>Landmarks:</strong> {bay.nearby_pois}
            </div>
          )}
        </div>

        {/* Compact 4W / SUV Footprint Guard */}
        {vehicle === "4W" && isCompact4W && (
          <div
            className="card"
            style={{ background: "#FFFBEB", borderColor: "var(--status-amber)" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, color: "#92400E" }}>
              <AlertTriangle size={16} /> Compact 4W / Hatchback Only (No Large SUV)
            </div>
            <div className="muted" style={{ color: "#92400E" }}>
              Lane width (~{widthM}m) is tight for wide SUVs. Verify turning clearance at entrance.
            </div>
          </div>
        )}

        {/* Flex-Zone Schedule */}
        <div className="card">
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, fontSize: 13 }}>
            <Clock size={15} /> 24-Hour Kerb &amp; Flex-Zone Schedule
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr 1.5fr", gap: 4, height: 10, borderRadius: 999, overflow: "hidden" }}>
            <div style={{ background: "var(--status-amber)" }} title="07:00-10:30 Loading" />
            <div style={{ background: "var(--status-emerald)" }} title="10:30-17:30 2W+4W Parking" />
            <div style={{ background: "var(--brand-blue)" }} title="17:30-22:30 Peak 2W + Express" />
          </div>
          <div className="muted">• 07:00–10:30 AM: Shop Loading / PUDO</div>
          <div className="muted">• 10:30 AM–05:30 PM: Public 2W + Compact 4W (₹5 / 2 hrs)</div>
          <div className="muted">• 05:30–10:30 PM: Peak Market 2W + 15m Express</div>
        </div>

        {/* Actions */}
        <a className="btn" href={whatsappUrl} target="_blank" rel="noreferrer">
          <Share2 size={15} /> Share Entrance via WhatsApp
        </a>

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
              onClose();
            }}
          >
            <CheckCircle2 size={16} /> {t.parkHere}
          </button>
        </div>
      </div>
    </div>
  );
}
