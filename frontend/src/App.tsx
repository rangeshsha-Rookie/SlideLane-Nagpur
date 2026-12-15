import { useEffect, useState } from "react";
import {
  BarChart3,
  MapPin,
  Menu,
  QrCode,
  ShieldAlert,
  Store,
  X,
} from "lucide-react";
import { TRANSLATIONS, type Lang } from "./lib/i18n";
import AdminOpsPage from "./pages/AdminOpsPage";
import DriverMapPage from "./pages/DriverMapPage";
import NmcDashboard from "./pages/NmcDashboard";
import QrPosterPage from "./pages/QrPosterPage";
import VerifierPage from "./pages/VerifierPage";

type PrimaryMode = "driver" | "verifier" | "municipal";
type MunicipalSection = "nmc" | "admin" | "qr";

export default function App() {
  const [mode, setMode] = useState<PrimaryMode>("driver");
  const [municipalSection, setMunicipalSection] = useState<MunicipalSection>("nmc");
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem("sidelane_lang");
    return saved === "mr" || saved === "hi" ? saved : "en";
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    localStorage.setItem("sidelane_lang", lang);
  }, [lang]);

  const switchMode = (next: PrimaryMode) => {
    setMode(next);
    setMobileMenuOpen(false);
  };

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand-wrap">
          <span className="brand-mark" aria-hidden="true">
            <MapPin size={18} />
          </span>
          <span className="brand-text">{t.appTitle}</span>
        </div>

        <div className="nav-right">
          <nav className="nav-tabs-desktop" aria-label="Primary Navigation">
            <button
              className={mode === "driver" ? "btn sm primary-blue" : "btn sm"}
              onClick={() => switchMode("driver")}
            >
              <MapPin size={14} /> {t.driverTab}
            </button>
            <button
              className={mode === "verifier" ? "btn sm primary-blue" : "btn sm"}
              onClick={() => switchMode("verifier")}
            >
              <Store size={14} /> {t.verifierTab}
            </button>
            <button
              className={mode === "municipal" ? "btn sm primary-blue" : "btn sm"}
              onClick={() => switchMode("municipal")}
            >
              <BarChart3 size={14} /> {t.municipalTab}
            </button>
          </nav>

          {/* EN / मराठी / हिं Segmented Control */}
          <div className="lang-segmented" role="group" aria-label="Language selector">
            {(
              [
                ["en", "EN"],
                ["mr", "मराठी"],
                ["hi", "हिं"],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                className={lang === code ? "lang-btn active" : "lang-btn"}
                onClick={() => setLang(code)}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            className="btn sm mobile-menu-btn"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
            <span>{t.staffMenu}</span>
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="mobile-nav-drawer">
          <button
            className={mode === "driver" ? "btn primary-blue" : "btn"}
            onClick={() => switchMode("driver")}
          >
            <MapPin size={16} /> {t.driverTab}
          </button>
          <button
            className={mode === "verifier" ? "btn primary-blue" : "btn"}
            onClick={() => switchMode("verifier")}
          >
            <Store size={16} /> {t.verifierTab}
          </button>
          <button
            className={mode === "municipal" ? "btn primary-blue" : "btn"}
            onClick={() => switchMode("municipal")}
          >
            <BarChart3 size={16} /> {t.municipalTab}
          </button>
        </div>
      )}

      <main className="main-area">
        {mode === "driver" && <DriverMapPage t={t} />}
        {mode === "verifier" && <VerifierPage t={t} />}
        {mode === "municipal" && (
          <div className="console-layout">
            <aside className="console-sidebar">
              <button
                className={`btn console-nav-btn ${municipalSection === "nmc" ? "active" : ""}`}
                onClick={() => setMunicipalSection("nmc")}
              >
                <BarChart3 size={16} /> {t.nmcImpact}
              </button>
              <button
                className={`btn console-nav-btn ${municipalSection === "admin" ? "active" : ""}`}
                onClick={() => setMunicipalSection("admin")}
              >
                <ShieldAlert size={16} /> {t.adminOps}
              </button>
              <button
                className={`btn console-nav-btn ${municipalSection === "qr" ? "active" : ""}`}
                onClick={() => setMunicipalSection("qr")}
              >
                <QrCode size={16} /> {t.qrStudio}
              </button>
            </aside>
            <section className="console-content">
              {municipalSection === "nmc" && <NmcDashboard t={t} />}
              {municipalSection === "admin" && <AdminOpsPage />}
              {municipalSection === "qr" && <QrPosterPage />}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
