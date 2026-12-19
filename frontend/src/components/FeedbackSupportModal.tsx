import { useState } from "react";
import { CheckCircle2, Mail, MessageSquare, PhoneCall, Send, X } from "lucide-react";
import { submitAppFeedback } from "../lib/api";

interface Props {
  onClose: () => void;
}

const FEEDBACK_KEY = "sidelane_nagpur_feedback_v1";

export default function FeedbackSupportModal({ onClose }: Props) {
  const [category, setCategory] = useState<"Suggest New Lane" | "App Bug / UX" | "Wrong Rate / Sign">("Suggest New Lane");
  const [location, setLocation] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);
  const [submittedMsg, setSubmittedMsg] = useState<string>("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLoc = location.trim();
    const cleanMsg = message.trim() || cleanLoc;
    if (cleanMsg.length < 2) return;
    setSaving(true);
    setSubmittedMsg("");
    try {
      const res = await submitAppFeedback({
        category,
        location: cleanLoc,
        message: cleanMsg,
      });
      setSubmittedMsg(`Saved (${res.feedback_id}) — sent to SideLane Admin Ops inbox.`);
      setLocation("");
      setMessage("");
    } catch {
      try {
        const existing = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || "[]");
        const localId = `FB-${Date.now().toString().slice(-5)}`;
        existing.unshift({
          id: localId,
          category,
          location: cleanLoc,
          message: cleanMsg,
          created_at: new Date().toISOString(),
        });
        localStorage.setItem(FEEDBACK_KEY, JSON.stringify(existing.slice(0, 50)));
        setSubmittedMsg(`Offline fallback (${localId}) — saved locally until backend reconnects.`);
        setLocation("");
        setMessage("");
      } catch {
        // ignore storage restrictions
      }
    } finally {
      setSaving(false);
    }
  };

  const waHref = `https://wa.me/918850916225?text=${encodeURIComponent(
    `SideLane Nagpur Feedback (${category})${location ? ` — ${location}` : ""}`
  )}`;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Feedback and Support">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ gap: 12 }}>
        <div className="row-between">
          <div>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Feedback &amp; Support</h3>
            <div className="muted" style={{ fontSize: 12 }}>
              Suggest a side-lane or reach SideLane Nagpur helpdesk
            </div>
          </div>
          <button className="btn sm sheet-close-btn" onClick={onClose} aria-label="Close feedback">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="card" style={{ background: "var(--surface-subtle)", gap: 10 }}>
          <div className="chips-scroll" style={{ flexWrap: "wrap" }}>
            {(["Suggest New Lane", "App Bug / UX", "Wrong Rate / Sign"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                className={category === cat ? "chip active-blue" : "chip"}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <input
            type="text"
            aria-label="Location or Landmark"
            placeholder="Location / Landmark (e.g. Behind Bata, Sitabuldi)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            style={{ minHeight: 42, borderRadius: 10, border: "1.5px solid var(--border-default)", padding: "8px 12px" }}
          />

          <textarea
            aria-label="Feedback Message"
            rows={3}
            placeholder="Share details, lane tip, or issue..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            style={{ borderRadius: 10, border: "1.5px solid var(--border-default)", padding: "8px 12px", fontFamily: "inherit", resize: "vertical" }}
          />

          <button type="submit" className="btn primary-blue" disabled={saving}>
            <Send size={14} /> {saving ? "Sending..." : "Submit Feedback"}
          </button>

          {submittedMsg && (
            <div className="badge ok" style={{ whiteSpace: "normal", padding: "6px 10px" }}>
              <CheckCircle2 size={13} /> {submittedMsg}
            </div>
          )}
        </form>

        <div className="card" style={{ gap: 8 }}>
          <strong style={{ fontSize: 14 }}>Official Support &amp; Helpline</strong>
          <div className="row-between" style={{ fontSize: 12.5, flexWrap: "wrap", gap: 4 }}>
            <span className="muted">SideLane WhatsApp Desk</span>
            <strong className="mono-id tabular">+91 88509 16225 / +91 98671 36955</strong>
          </div>
          <div className="row-between" style={{ fontSize: 12.5, flexWrap: "wrap", gap: 4 }}>
            <span className="muted">Support Email</span>
            <strong className="mono-id" style={{ wordBreak: "break-all" }}>uttammaurya7167@gmail.com</strong>
          </div>
          <div className="row-between" style={{ fontSize: 12.5 }}>
            <span className="muted"><PhoneCall size={12} /> NMC Traffic Helpline</span>
            <strong className="mono-id tabular">1095 / 112</strong>
          </div>
          <div className="actions-grid-2">
            <a className="btn sm primary-emerald" href={waHref} target="_blank" rel="noreferrer">
              <MessageSquare size={14} /> WhatsApp Help
            </a>
            <a className="btn sm" href="mailto:uttammaurya7167@gmail.com?subject=SideLane%20Nagpur%20Support">
              <Mail size={14} /> Email Support
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
