import { useState } from "react";
import DriverMapPage from "./pages/DriverMapPage";
import VerifierPage from "./pages/VerifierPage";
import AdminOpsPage from "./pages/AdminOpsPage";
import NmcDashboard from "./pages/NmcDashboard";

type Tab = "driver" | "verifier" | "admin" | "nmc";

export default function App() {
  const [tab, setTab] = useState<Tab>("driver");

  return (
    <div className="app-shell">
      <nav className="top-nav">
        <div className="brand">SideLane Nagpur</div>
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
        </div>
      </nav>
      <main className="main-area">
        {tab === "driver" && <DriverMapPage />}
        {tab === "verifier" && <VerifierPage />}
        {tab === "admin" && <AdminOpsPage />}
        {tab === "nmc" && <NmcDashboard />}
      </main>
    </div>
  );
}
