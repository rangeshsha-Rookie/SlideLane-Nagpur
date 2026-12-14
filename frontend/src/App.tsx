import { useEffect, useState } from "react";
import DriverMapPage from "./pages/DriverMapPage";
import VerifierPage from "./pages/VerifierPage";
import AdminOpsPage from "./pages/AdminOpsPage";
import NmcDashboard from "./pages/NmcDashboard";
import QrPosterPage from "./pages/QrPosterPage";

type Tab = "driver" | "verifier" | "admin" | "nmc" | "qr";
type Lang = "en" | "hi" | "mr";

export default function App() {
  const [tab, setTab] = useState<Tab>("driver");
  const [lang, setLang] = useState<Lang>("en");
  const [brandTitle, setBrandTitle] = useState<string>("SideLane Nagpur");

  useEffect(() => {
    fetch(`/locales/${lang}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.appTitle) setBrandTitle(d.appTitle);
      })
      .catch(() => setBrandTitle("SideLane Nagpur"));
  }, [lang]);

  return (
    <div className="app-shell">
      <nav className="top-nav">
        <div className="brand">{brandTitle}</div>
        <div className="nav-tabs">
          <button className={tab === "driver" ? "btn primary" : "btn"} onClick={() => setTab("driver")}>
            Driver Map
          </button>
          <button className={tab === "verifier" ? "btn primary" : "btn"} onClick={() => setTab("verifier")}>
            Shopkeeper / Attendant
          </button>
          <button className={tab === "admin" ? "btn primary" : "btn"} onClick={() => setTab("admin")}>
            Admin Ops
          </button>
          <button className={tab === "nmc" ? "btn primary" : "btn"} onClick={() => setTab("nmc")}>
            NMC Dashboard
          </button>
          <button className={tab === "qr" ? "btn primary" : "btn"} onClick={() => setTab("qr")}>
            QR Poster Studio
          </button>
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} aria-label="Language">
            <option value="en">EN</option>
            <option value="hi">हिं</option>
            <option value="mr">म</option>
          </select>
        </div>
      </nav>
      <main className="main-area">
        {tab === "driver" && <DriverMapPage />}
        {tab === "verifier" && <VerifierPage />}
        {tab === "admin" && <AdminOpsPage />}
        {tab === "nmc" && <NmcDashboard />}
        {tab === "qr" && <QrPosterPage />}
      </main>
    </div>
  );
}
