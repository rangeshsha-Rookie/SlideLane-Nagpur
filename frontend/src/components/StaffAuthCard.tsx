import { useState } from "react";
import { KeyRound, LogOut, ShieldAlert, ShieldCheck, UserPlus } from "lucide-react";
import { loginStaff, partnerSignup, type StaffSession } from "../lib/api";

const STORAGE_KEY = "sidelane_staff_session";

export function loadStaffSession(): StaffSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StaffSession) : null;
  } catch {
    return null;
  }
}

interface Props {
  session: StaffSession | null;
  onSessionChange: (next: StaffSession | null) => void;
  allowPartnerSignup?: boolean;
}

export default function StaffAuthCard({ session, onSessionChange, allowPartnerSignup = false }: Props) {
  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState<string>(allowPartnerSignup ? "shopkeeper@sidelane.nagpur" : "admin@sidelane.nagpur");
  const [password, setPassword] = useState<string>("demo1234");
  const [err, setErr] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  // Partner Sign-Up onboarding fields (Shopkeeper / Watchman)
  const [suName, setSuName] = useState<string>("");
  const [suContact, setSuContact] = useState<string>("");
  const [suRole, setSuRole] = useState<"shopkeeper" | "watchman">("shopkeeper");
  const [suZone, setSuZone] = useState<string>("ZONE-SIT");
  const [suLane, setSuLane] = useState<string>("");
  const [suMsg, setSuMsg] = useState<string>("");

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setSuMsg("");
    setLoading(true);
    try {
      const res = await partnerSignup({
        full_name: suName,
        contact: suContact,
        role: suRole,
        zone: suZone,
        lane_or_compound_name: suLane,
      });
      setSuMsg(`${res.request_id} (${res.status}): ${res.message}`);
      setSuName("");
      setSuContact("");
      setSuLane("");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Partner registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const s = await loginStaff(email.trim(), password);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      onSessionChange(s);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "401 Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    onSessionChange(null);
  };

  if (session) {
    return (
      <div className="card saved-card">
        <div className="row-between" style={{ flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className="badge ok">
              <ShieldCheck size={12} /> Signed In: {session.role}
            </span>
            <span className="badge blue">Zone Scope: {session.zone}</span>
            <span className="muted">{session.email}</span>
          </div>
          <button className="btn sm" onClick={handleLogout}>
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="row-between" style={{ flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, fontSize: 14 }}>
          {authTab === "signin" ? <KeyRound size={16} /> : <UserPlus size={16} />}
          {allowPartnerSignup
            ? "Shopkeeper & Watchman Access (Sign In / Partner Sign Up)"
            : "Official NMC Staff & Auditor Sign-In (RBAC)"}
        </div>
        {allowPartnerSignup && (
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className={authTab === "signin" ? "chip active-blue" : "chip"}
              onClick={() => {
                setAuthTab("signin");
                setErr("");
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={authTab === "signup" ? "chip active-blue" : "chip"}
              onClick={() => {
                setAuthTab("signup");
                setErr("");
              }}
            >
              Partner Sign Up
            </button>
          </div>
        )}
      </div>

      {authTab === "signin" ? (
        <>
          <div className="chips-scroll">
            {(allowPartnerSignup
              ? ["shopkeeper@sidelane.nagpur", "watchman@sidelane.nagpur", "verifier@sidelane.nagpur"]
              : ["admin@sidelane.nagpur", "verifier@sidelane.nagpur", "nmc@nagpur.gov.in"]
            ).map((preset) => (
              <button
                key={preset}
                type="button"
                className={email === preset ? "chip active-blue" : "chip"}
                onClick={() => setEmail(preset)}
              >
                {preset.split("@")[0]}
              </button>
            ))}
          </div>

          <form onSubmit={handleLogin} className="actions-grid-2" style={{ alignItems: "center" }}>
            <input
              type="text"
              aria-label="Staff Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Staff email or phone"
            />
            <div style={{ display: "flex", gap: 8 }}>
              <input
                type="password"
                aria-label="Staff Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password / PIN"
                style={{ flex: 1, minHeight: 44, borderRadius: 8, border: "1.5px solid var(--border-strong)", padding: "8px 12px" }}
              />
              <button type="submit" className="btn primary-blue" disabled={loading}>
                {loading ? "..." : "Sign In"}
              </button>
            </div>
          </form>
        </>
      ) : (
        <form onSubmit={handleSignup} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="actions-grid-2">
            <input
              type="text"
              placeholder="Full Name / Shop or Gate Name"
              value={suName}
              onChange={(e) => setSuName(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Phone Number or Email"
              value={suContact}
              onChange={(e) => setSuContact(e.target.value)}
              required
            />
          </div>
          <div className="actions-grid-2">
            <select aria-label="Partner Role" value={suRole} onChange={(e) => setSuRole(e.target.value as "shopkeeper" | "watchman")}>
              <option value="shopkeeper">Side-Lane Shopkeeper (Overflow Brake)</option>
              <option value="watchman">Track-B Watchman (Digital Pass)</option>
            </select>
            <select aria-label="Partner Zone" value={suZone} onChange={(e) => setSuZone(e.target.value)}>
              <option value="ZONE-SIT">Sitabuldi (ZONE-SIT)</option>
              <option value="ZONE-DHA">Dharampeth (ZONE-DHA)</option>
              <option value="ZONE-SAD">Sadar (ZONE-SAD)</option>
            </select>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              type="text"
              placeholder="Lane or Compound Address (e.g. Behind Bata Showroom)"
              value={suLane}
              onChange={(e) => setSuLane(e.target.value)}
              required
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn primary-emerald" disabled={loading}>
              {loading ? "..." : "Request Onboarding"}
            </button>
          </div>
          {suMsg && (
            <div className="badge ok" style={{ alignSelf: "flex-start" }}>
              <ShieldCheck size={12} /> {suMsg}
            </div>
          )}
        </form>
      )}

      {err && (
        <div className="badge danger" style={{ alignSelf: "flex-start" }}>
          <ShieldAlert size={12} /> {err}
        </div>
      )}
    </div>
  );
}
