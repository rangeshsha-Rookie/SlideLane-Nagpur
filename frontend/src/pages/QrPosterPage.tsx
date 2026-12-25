import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, Printer, Share2 } from "lucide-react";
import { fetchNearbyParking, type ParkingCandidate } from "../lib/api";

const ZONES: Record<string, { label: string; shortUrl: string; lat: number; lon: number }> = {
  "ZONE-SIT": { label: "Sitabuldi (ZONE-SIT)", shortUrl: "sidelane.app/sit", lat: 21.1436, lon: 79.0835 },
  "ZONE-DHA": { label: "Dharampeth (ZONE-DHA)", shortUrl: "sidelane.app/dha", lat: 21.1408, lon: 79.063 },
  "ZONE-SAD": { label: "Sadar (ZONE-SAD)", shortUrl: "sidelane.app/sad", lat: 21.1586, lon: 79.0808 },
};

const POLE_COPY: Record<"en" | "mr" | "hi", { warn: string; cta: string; footer: string }> = {
  en: {
    warn: "NO PARKING HERE — ₹500 FINE",
    cta: "Scan for Legal ₹5 Side-Lane Parking 80m Ahead →",
    footer: "Nagpur Municipal Corporation • Verified Zero-App Entry",
  },
  mr: {
    warn: "येथे पार्किंग नाही — ₹500 दंड",
    cta: "80m पुढे अधिकृत ₹5 साइड-लेन पार्किंगसाठी स्कॅन करा →",
    footer: "नागपूर महानगरपालिका • थेट वेब नकाशा",
  },
  hi: {
    warn: "यहाँ पार्किंग मना है — ₹500 चालान",
    cta: "80m आगे वैध ₹5 साइड-लेन पार्किंग के लिए स्कैन करें →",
    footer: "नागपुर नगर निगम • बिना ऐप डाउनलोड के सीधा खोलें",
  },
};

const STANDEE_COPY: Record<"en" | "mr" | "hi", { warn: string; cta: string; footer: string }> = {
  en: {
    warn: "CUSTOMER PARKING • ₹5 SIDE-LANE",
    cta: "Scan for Legal Nearby Parking & Save Spot →",
    footer: "SideLane Nagpur • Partner Shop Guide",
  },
  mr: {
    warn: "ग्राहक पार्किंग • ₹5 साइड-लेन",
    cta: "जवळची अधिकृत पार्किंग शोधण्यासाठी स्कॅन करा →",
    footer: "साइडलेन नागपूर • भागीदार दुकान मदत",
  },
  hi: {
    warn: "ग्राहक पार्किंग • ₹5 साइड-लेन",
    cta: "पास की वैध पार्किंग देखने के लिए स्कैन करें →",
    footer: "साइडलेन नागपुर • पार्टनर शॉप गाइड",
  },
};

const GATE_COPY: Record<"en" | "mr" | "hi", { warn: string; cta: string; footer: string }> = {
  en: {
    warn: "LEGAL TRACK-B PARKING • FIXED ₹10",
    cta: "Scan to Check In & Unlock Rate Shield →",
    footer: "Owner-Authorized Compound • Zero Overcharging",
  },
  mr: {
    warn: "अधिकृत ट्रॅक-B पार्किंग • निश्चित ₹10",
    cta: "चेक-इन आणि अधिकृत दर पावतीसाठी स्कॅन करा →",
    footer: "मालक-मान्यताप्राप्त जागा • अतिरिक्त शुल्क नाही",
  },
  hi: {
    warn: "वैध ट्रैक-B पार्किंग • तय ₹10 दर",
    cta: "चेक-इन और रेट शील्ड के लिए स्कैन करें →",
    footer: "मालिक-स्वीकृत परिसर • कोई अतिरिक्त शुल्क नहीं",
  },
};

const COUNTER_STICKER_COPY: Record<"en" | "mr" | "hi", { warn: string; cta: string; footer: string }> = {
  en: {
    warn: "STAFF ONLY — OVERFLOW BRAKE",
    cta: "Partner Login Required • Lane {bay} →",
    footer: "Do Not Scan for Driver Parking • Partner Counter Use Only",
  },
  mr: {
    warn: "फक्त दुकानदार / स्टाफसाठी — ओव्हरफ्लो ब्रेक",
    cta: "पार्टनर लॉगिन आवश्यक • लेन {bay} →",
    footer: "ड्रायव्हर पार्किंगसाठी स्कॅन करू नका • फक्त काउंटर वापरासाठी",
  },
  hi: {
    warn: "केवल दुकानदार / स्टाफ के लिए — ओवरफ्लो ब्रेक",
    cta: "पार्टनर लॉगिन ज़रूरी • लेन {bay} →",
    footer: "ड्राइवर पार्किंग के लिए स्कैन न करें • केवल काउंटर उपयोग के लिए",
  },
};

export default function QrPosterPage() {
  const [zone, setZone] = useState<string>("ZONE-SIT");
  const [format, setFormat] = useState<string>("Pole Board (A3)");
  const [lanes, setLanes] = useState<ParkingCandidate[]>([]);
  const [bayCode, setBayCode] = useState<string>("SL-CAND-006");
  const [posterLang, setPosterLang] = useState<"en" | "mr" | "hi">("en");
  const [copied, setCopied] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const z = ZONES[zone];
  const isCounterSticker = format === "Shopkeeper Counter Sticker";
  const isGateSticker = format === "Gate Sticker (15cm)";
  const isStandee = format === "Counter Standee (A5)";
  const needsBayPicker = isCounterSticker || isGateSticker;

  useEffect(() => {
    fetchNearbyParking(z.lat, z.lon, "2W", 1200)
      .then((d) => {
        setLanes(d.results);
        if (d.results.length && !d.results.some((r) => r.parking_id === bayCode)) {
          setBayCode(d.results[0].parking_id);
        }
      })
      .catch(() => {});
  }, [zone]);

  const activeBay = bayCode.trim() || "SL-CAND-006";
  const counterCopy = COUNTER_STICKER_COPY[posterLang];
  const copy = isCounterSticker
    ? {
        warn: counterCopy.warn,
        cta: counterCopy.cta.replace("{bay}", activeBay),
        footer: counterCopy.footer,
      }
    : isGateSticker
    ? GATE_COPY[posterLang]
    : isStandee
    ? STANDEE_COPY[posterLang]
    : POLE_COPY[posterLang];
  const targetUrl = isCounterSticker
    ? `${window.location.origin}/?tab=verifier&hub=${zone}&bay=${encodeURIComponent(activeBay)}`
    : isGateSticker
    ? `${window.location.origin}/?hub=${zone}&bay=${encodeURIComponent(activeBay)}`
    : `${window.location.origin}/?hub=${zone}`;
  const isLocalHost =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const displayShortUrl = isCounterSticker
    ? `${window.location.host}/?tab=verifier&bay=${activeBay}`
    : isGateSticker
    ? `${window.location.host}/?hub=${zone}&bay=${activeBay}`
    : isLocalHost
    ? `${z.shortUrl} (${window.location.host})`
    : `${window.location.host}/?hub=${zone}`;
  const fileSlug = isCounterSticker
    ? `sidelane-staff-${activeBay.toLowerCase()}`
    : isGateSticker
    ? `sidelane-gate-${activeBay.toLowerCase()}-${posterLang}`
    : `sidelane-${zone.toLowerCase()}-${posterLang}`;

  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(
      canvasRef.current,
      targetUrl,
      {
        width: 210,
        margin: 2,
        color: { dark: "#0F172A", light: "#FFFFFF" },
      },
      () => {}
    );
  }, [targetUrl]);

  const buildPosterCanvas = async (): Promise<HTMLCanvasElement> => {
    const out = document.createElement("canvas");
    out.width = 720;
    out.height = 960;
    const ctx = out.getContext("2d")!;

    // Poster background (high-contrast yellow)
    ctx.fillStyle = "#FACC15";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 14;
    ctx.strokeRect(18, 18, out.width - 36, out.height - 36);

    // Warning header
    ctx.fillStyle = "#991B1B";
    ctx.font = "900 36px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(copy.warn, out.width / 2, 108, out.width - 80);

    ctx.fillStyle = "#0F172A";
    ctx.font = "700 22px sans-serif";
    ctx.fillText(`${z.label} • ${format}`, out.width / 2, 154);

    // QR card container
    const qrCanvas = document.createElement("canvas");
    await QRCode.toCanvas(qrCanvas, targetUrl, {
      width: 420,
      margin: 2,
      color: { dark: "#0F172A", light: "#FFFFFF" },
    });
    const qrX = (out.width - 440) / 2;
    const qrY = 200;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(qrX, qrY, 440, 440);
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 6;
    ctx.strokeRect(qrX, qrY, 440, 440);
    ctx.drawImage(qrCanvas, qrX + 10, qrY + 10, 420, 420);

    // CTA
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 26px sans-serif";
    ctx.fillText(copy.cta, out.width / 2, 710, out.width - 80);

    // Bottom dark bar
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(48, 765, out.width - 96, 128);
    ctx.fillStyle = "#FACC15";
    ctx.font = "800 22px sans-serif";
    ctx.fillText(displayShortUrl, out.width / 2, 820, out.width - 120);
    ctx.fillStyle = "#E2E8F0";
    ctx.font = "600 18px sans-serif";
    ctx.fillText(copy.footer, out.width / 2, 862, out.width - 120);

    return out;
  };

  const triggerDownload = (href: string, filename: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const downloadRaster = async (mime: "image/png" | "image/jpeg", ext: "png" | "jpg") => {
    const c = await buildPosterCanvas();
    triggerDownload(c.toDataURL(mime, 0.95), `${fileSlug}-poster.${ext}`);
  };

  const downloadSvg = async () => {
    const svg = await QRCode.toString(targetUrl, {
      type: "svg",
      margin: 2,
      color: { dark: "#0F172A", light: "#FFFFFF" },
    });
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `${fileSlug}-qr.svg`);
    URL.revokeObjectURL(url);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `SideLane Nagpur — Legal ₹5 Parking near ${z.label}: ${targetUrl}`
  )}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="row-between no-print" style={{ flexWrap: "wrap", gap: 10 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
            Pre-Choke QR Poster &amp; Standee Studio
          </h2>
          <div className="muted">
            Offline QR generator • Multi-format export (PNG, JPG, SVG, PDF) for Admin print &amp; mobile shopkeepers
          </div>
        </div>
        <button className="btn sm primary-blue" onClick={() => window.print()}>
          <Printer size={14} /> Print / Save PDF
        </button>
      </div>

      {/* Responsive 2-Column Studio (Controls + Textured Preview Stage) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 16,
          alignItems: "start",
        }}
      >
        {/* Left Controls & Downloads */}
        <div className="card no-print" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <strong style={{ fontSize: 15 }}>1. Configure Corridor &amp; Format</strong>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <label className="muted" style={{ fontWeight: 700 }}>
              Nagpur Pilot Corridor
            </label>
            <select aria-label="Poster Zone" value={zone} onChange={(e) => setZone(e.target.value)}>
              {Object.entries(ZONES).map(([id, info]) => (
                <option key={id} value={id}>
                  {info.label}
                </option>
              ))}
            </select>

            <label className="muted" style={{ fontWeight: 700 }}>
              Physical Format
            </label>
            <select aria-label="Poster Format" value={format} onChange={(e) => setFormat(e.target.value)}>
              <option value="Pole Board (A3)">Pole Board (A3 — Signal Pre-Choke)</option>
              <option value="Counter Standee (A5)">Counter Standee (A5 — Main-Street Shop)</option>
              <option value="Gate Sticker (15cm)">Gate / Shutter Sticker (Track-B)</option>
              <option value="Shopkeeper Counter Sticker">Shopkeeper Counter Sticker (1-Tap Brake QR)</option>
            </select>

            {needsBayPicker && (
              <>
                <label className="muted" style={{ fontWeight: 700 }}>
                  Pre-Scoped Lane / Gate (`?bay=`)
                </label>
                {lanes.length > 0 ? (
                  <select
                    aria-label="Pre-Scoped Lane ID"
                    value={bayCode}
                    onChange={(e) => setBayCode(e.target.value)}
                  >
                    {lanes.map((l) => (
                      <option key={l.parking_id} value={l.parking_id}>
                        {l.parking_id} — {l.parking_name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    aria-label="Pre-Scoped Lane ID"
                    value={bayCode}
                    onChange={(e) => setBayCode(e.target.value)}
                    placeholder="e.g. SL-CAND-006"
                  />
                )}
              </>
            )}

            <label className="muted" style={{ fontWeight: 700 }}>
              Poster Language
            </label>
            <div className="chips-scroll">
              {(
                [
                  ["en", "English"],
                  ["mr", "मराठी"],
                  ["hi", "हिन्दी"],
                ] as const
              ).map(([code, lbl]) => (
                <button
                  key={code}
                  type="button"
                  className={posterLang === code ? "chip active-blue" : "chip"}
                  onClick={() => setPosterLang(code)}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <strong style={{ fontSize: 15, marginTop: 4 }}>2. Download &amp; Share</strong>
          <div className="actions-grid-2">
            <button className="btn primary-blue" onClick={() => downloadRaster("image/png", "png")}>
              <Download size={15} /> Download PNG
            </button>
            <button className="btn primary-emerald" onClick={() => downloadRaster("image/jpeg", "jpg")}>
              <Download size={15} /> Download JPG
            </button>
            <button className="btn" onClick={downloadSvg}>
              <Download size={15} /> Download SVG
            </button>
            <button className="btn" onClick={() => window.print()}>
              <Printer size={15} /> Print / PDF
            </button>
          </div>

          <div className="actions-grid-2">
            <button className="btn sm" onClick={handleCopyLink}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied Hub URL" : "Copy Hub Link"}
            </button>
            <a className="btn sm" href={whatsappShareUrl} target="_blank" rel="noreferrer">
              <Share2 size={14} /> Share on WhatsApp
            </a>
          </div>

          <div className="muted mono-id" style={{ wordBreak: "break-all" }}>
            Target: {targetUrl}
          </div>
        </div>

        {/* Right Textured Preview Stage (No Blank Void) */}
        <div
          style={{
            background:
              "radial-gradient(circle at 20% 20%, #1E293B 0%, #0F172A 100%)",
            backgroundImage:
              "radial-gradient(rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(145deg, #1E293B 0%, #0F172A 100%)",
            backgroundSize: "18px 18px, 100% 100%",
            borderRadius: 16,
            padding: "24px 16px",
            border: "1.5px solid #334155",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
          }}
        >
          <span
            className="badge blue no-print"
            style={{
              background: "#1E293B",
              color: "#93C5FD",
              borderColor: "#3B82F6",
              whiteSpace: "normal",
              textAlign: "center",
              maxWidth: "100%",
            }}
          >
            Live {format} Preview • High-Contrast Outdoor Print
          </span>

          <div
            className="card"
            style={{
              maxWidth: 360,
              width: "100%",
              background: "#FACC15",
              border: "3px solid #0F172A",
              textAlign: "center",
              padding: 20,
              boxShadow: "0 18px 36px rgba(0, 0, 0, 0.45)",
            }}
          >
            <div style={{ fontWeight: 900, fontSize: 19, color: "#991B1B" }}>
              {copy.warn}
            </div>
            <div style={{ color: "#0F172A", fontWeight: 700, fontSize: 12, marginTop: 2 }}>
              {z.label} • {format}
            </div>
            <div
              style={{
                display: "inline-block",
                margin: "12px auto",
                background: "#FFFFFF",
                padding: 8,
                borderRadius: 10,
                border: "2.5px solid #0F172A",
              }}
            >
              <canvas ref={canvasRef} style={{ display: "block", width: 190, height: 190 }} />
            </div>
            <div style={{ fontWeight: 800, fontSize: 15, color: "#0F172A" }}>
              {copy.cta}
            </div>
            <div
              style={{
                marginTop: 10,
                background: "#0F172A",
                color: "#FACC15",
                padding: "9px 12px",
                borderRadius: 8,
                fontWeight: 800,
                fontSize: 13,
              }}
            >
              <div style={{ wordBreak: "break-all" }}>{displayShortUrl}</div>
              <div style={{ fontSize: 11, color: "#E2E8F0", fontWeight: 600, marginTop: 2 }}>
                {copy.footer}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
