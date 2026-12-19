import { useState } from "react";
import { ArrowLeftRight, KeyRound, LogOut, ShieldAlert, ShieldCheck, UserPlus } from "lucide-react";
import { loginStaff, partnerSignup, type StaffSession } from "../lib/api";
import { TRANSLATIONS, type TranslationSet } from "../lib/i18n";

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
  compactWhenSignedIn?: boolean;
  t?: TranslationSet;
}

export default function StaffAuthCard({
  session,
  onSessionChange,
  allowPartnerSignup = false,
  compactWhenSignedIn = true,
  t = TRANSLATIONS.en,
}: Props) {
  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [expanded, setExpanded] = useState<boolean>(false);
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
      setExpanded(false);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "401 Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    onSessionChange(null);
    setExpanded(false);
  };

  if (session && compactWhenSignedIn && !expanded) {
    return (
      <div className="card" style={{ padding: "10px 14px", borderRadius: 14 }}>
        <div className="row-between" style={{ flexWrap: "wrap", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", minWidth: 0 }}>
            <span className="badge ok">
              <ShieldCheck size={12} /> {t.signedInLabel}
            </span>
            <span style={{ fontWeight: 700, fontSize: 13 }}>{session.role}</span>
            <span className="mono-id" style={{ color: "var(--ink-secondary)" }}>
              {session.zone}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button
              type="button"
              className="btn sm"
              style={{ borderColor: "transparent", color: "var(--brand-blue)", background: "#EFF6FF" }}
              onClick={() => setExpanded(true)}
            >
              <ArrowLeftRight size={13} /> {t.switchAccountBtn}
            </button>
            <button type="button" className="btn sm" onClick={handleLogout}>
              <LogOut size={13} /> {t.signOutBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card" style={{ borderRadius: 14, padding: 14, gap: 10 }}>
      {session && (
        <div className="row-between" style={{ flexWrap: "wrap", gap: 8, paddingBottom: 8, borderBottom: "1px solid var(--border-default)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className="badge ok">
              <ShieldCheck size={12} /> {t.signedInLabel}: {session.role}
            </span>
            <span className="badge blue">{t.zoneScopeLabel}: {session.zone}</span>
            <span className="muted">{session.email}</span>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {compactWhenSignedIn && (
              <button type="button" className="btn sm" onClick={() => setExpanded(false)}>
                Done
              </button>
            )}
            <button type="button" className="btn sm" onClick={handleLogout}>
              <LogOut size={14} /> {t.signOutBtn}
            </button>
          </div>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, fontSize: 13.5 }}>
          {authTab === "signin" ? <KeyRound size={15} /> : <UserPlus size={15} />}
          <span>{allowPartnerSignup ? t.partnerAccessTitle : t.officialAccessTitle}</span>
        </div>
        {allowPartnerSignup && (
          <div className="segmented-pill-bar">
            <button
              type="button"
              className={`segmented-pill-btn ${authTab === "signin" ? "active" : ""}`}
              onClick={() => {
                setAuthTab("signin");
                setErr("");
              }}
            >
              <KeyRound size={14} /> {t.signInBtn}
            </button>
            <button
              type="button"
              className={`segmented-pill-btn ${authTab === "signup" ? "active" : ""}`}
              onClick={() => {
                setAuthTab("signup");
                setErr("");
              }}
            >
              <UserPlus size={14} /> {t.partnerSignupBtn}
            </button>
          </div>
        )}
      </div>

      {authTab === "signin" ? (
        <>
          <div className="auth-role-grid">
            {(allowPartnerSignup
              ? ["shopkeeper@sidelane.nagpur", "watchman@sidelane.nagpur", "verifier@sidelane.nagpur"]
              : ["admin@sidelane.nagpur", "verifier@sidelane.nagpur", "nmc@nagpur.gov.in"]
            ).map((preset) => {
              const roleKey = preset.split("@")[0];
              const roleLabel =
                roleKey === "shopkeeper"
                  ? t.roleShopkeeper
                  : roleKey === "watchman"
                  ? t.roleWatchman
                  : roleKey === "verifier"
                  ? t.roleVerifier
                  : roleKey === "admin"
                  ? t.roleAdmin
                  : t.roleNmc;
              return (
                <button
                  key={preset}
                  type="button"
                  className={email === preset ? "chip active-blue" : "chip"}
                  onClick={() => {
                    setEmail(preset);
                    setPassword("demo1234");
                  }}
                >
                  {roleLabel}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleLogin} className="auth-form-grid">
            <input
              type="text"
              aria-label="Staff Email or Phone"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Staff email or registered phone"
              autoCapitalize="none"
              autoCorrect="off"
            />
            <div className="auth-pass-row">
              <input
                type="password"
                aria-label="Staff Password or Temp PIN"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Temp PIN (SL-xxxx) or Password"
                style={{ minHeight: 44, borderRadius: 8, border: "1.5px solid var(--border-strong)", padding: "8px 12px" }}
              />
              <button type="submit" className="btn primary-blue" disabled={loading} style={{ flexShrink: 0 }}>
                {loading ? "..." : t.signInBtn}
              </button>
            </div>
          </form>
        </>
      ) : (
        <form onSubmit={handleSignup} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="auth-form-grid">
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
          <div className="auth-form-grid">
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
          <div className="auth-pass-row">
            <input
              type="text"
              placeholder="Lane or Compound Address (e.g. Behind Bata Showroom)"
              value={suLane}
              onChange={(e) => setSuLane(e.target.value)}
              required
            />
            <button type="submit" className="btn primary-emerald" disabled={loading} style={{ flexShrink: 0 }}>
              {loading ? "..." : t.requestOnboardingBtn}
            </button>
          </div>
          {suMsg && (
            <div className="status-banner ok" role="status">
              <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{suMsg}</span>
            </div>
          )}
        </form>
      )}

      {err && (
        <div className="status-banner danger" role="alert">
          <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{err}</span>
        </div>
      )}
    </div>
  );
}
