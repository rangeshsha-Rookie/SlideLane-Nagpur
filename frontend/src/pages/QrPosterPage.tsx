import { useState } from "react";

const ZONES: Record<string, { label: string; shortUrl: string }> = {
  "ZONE-SIT": { label: "Sitabuldi (ZONE-SIT)", shortUrl: "sidelane.in/sit" },
  "ZONE-DHA": { label: "Dharampeth (ZONE-DHA)", shortUrl: "sidelane.in/dha" },
  "ZONE-SAD": { label: "Sadar (ZONE-SAD)", shortUrl: "sidelane.in/sad" },
};

export default function QrPosterPage() {
  const [zone, setZone] = useState<string>("ZONE-SIT");
  const [format, setFormat] = useState<string>("Pole Board (A3)");

  const z = ZONES[zone];
  const targetUrl = `${window.location.origin}/?hub=${zone}`;
  const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
    targetUrl
  )}`;

  return (
    <div className="single-panel">
      <div className="row-between">
        <h2>Printable QR Pole &amp; Shop Counter Poster Studio (ui_06)</h2>
        <button className="btn primary" onClick={() => window.print()}>
          Print / Save PDF
        </button>
      </div>

      <div className="controls-row" style={{ marginTop: 10 }}>
        <select value={zone} onChange={(e) => setZone(e.target.value)}>
          {Object.entries(ZONES).map(([id, info]) => (
            <option key={id} value={id}>
              {info.label}
            </option>
          ))}
        </select>
        <select value={format} onChange={(e) => setFormat(e.target.value)}>
          <option value="Pole Board (A3)">Pole Board (A3)</option>
          <option value="Counter Standee (A5)">Counter Standee (A5)</option>
        </select>
      </div>

      <div
        className="card"
        style={{
          marginTop: 16,
          maxWidth: 360,
          marginInline: "auto",
          background: "#FACC15",
          border: "3px solid #0F172A",
          textAlign: "center",
          padding: 20,
        }}
      >
        <div style={{ fontWeight: 900, fontSize: 20, color: "#991B1B" }}>
          NO PARKING HERE — ₹500 FINE
        </div>
        <div className="muted" style={{ color: "#0F172A", fontWeight: 700 }}>
          {z.label} • {format}
        </div>
        <img
          src={qrImg}
          alt="SideLane QR Code"
          style={{ width: 180, height: 180, margin: "10px auto", background: "#fff", padding: 8, borderRadius: 8 }}
        />
        <div style={{ fontWeight: 800, fontSize: 16, color: "#0F172A" }}>
          Scan for Legal ₹5 Side-Lane Parking 80m Ahead →
        </div>
        <div
          style={{
            marginTop: 10,
            background: "#0F172A",
            color: "#FACC15",
            padding: "8px 12px",
            borderRadius: 6,
            fontWeight: 800,
          }}
        >
          {z.shortUrl} • Nagpur Municipal Corporation
        </div>
      </div>
    </div>
  );
}
