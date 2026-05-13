import { useState } from "react";
import Sidebar from "../components/Sidebar";
import { useThemeStore } from "../store/themeStore";

export default function Settings() {
  const [refreshInterval, setRefreshInterval] = useState("10");
  const [alertThreshold, setAlertThreshold] = useState("medium");
  const [emailAlerts, setEmailAlerts] = useState(false);
  const [saved, setSaved] = useState(false);
  const { dark, toggle } = useThemeStore();

  const save = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <div className="topbar">
          <div>
            <div className="topbar-title">Settings</div>
            <div className="topbar-subtitle">Platform configuration and preferences</div>
          </div>
          <div className="topbar-right">
            <button className="btn btn-primary" onClick={save}>
              {saved ? "Saved" : "Save Changes"}
            </button>
          </div>
        </div>

        <div className="page-content">
          <div style={{ maxWidth: 720, display: "flex", flexDirection: "column", gap: 20 }}>

            {/* Monitoring */}
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Monitoring</div>
                  <div className="card-subtitle">Data refresh and polling settings</div>
                </div>
              </div>
              <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div style={row}>
                  <div>
                    <div style={settingLabel}>Auto-refresh interval</div>
                    <div style={settingDesc}>How often the dashboard polls for new data</div>
                  </div>
                  <select className="form-select" value={refreshInterval} onChange={e => setRefreshInterval(e.target.value)} style={{ width: 140 }}>
                    <option value="5">5 seconds</option>
                    <option value="10">10 seconds</option>
                    <option value="30">30 seconds</option>
                    <option value="60">1 minute</option>
                  </select>
                </div>
                <div style={divider} />
                <div style={row}>
                  <div>
                    <div style={settingLabel}>Default alert threshold</div>
                    <div style={settingDesc}>Minimum severity level to trigger an alert</div>
                  </div>
                  <select className="form-select" value={alertThreshold} onChange={e => setAlertThreshold(e.target.value)} style={{ width: 140 }}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Notifications */}
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Notifications</div>
                  <div className="card-subtitle">Alert delivery preferences</div>
                </div>
              </div>
              <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div style={row}>
                  <div>
                    <div style={settingLabel}>Email alerts</div>
                    <div style={settingDesc}>Send fault alerts to admin email</div>
                  </div>
                  <div style={toggleWrap} onClick={() => setEmailAlerts(!emailAlerts)}>
                    <div style={{ ...toggleTrack, background: emailAlerts ? "var(--accent)" : "var(--border)" }}>
                      <div style={{ ...toggleThumb, transform: emailAlerts ? "translateX(20px)" : "translateX(2px)" }} />
                    </div>
                  </div>
                </div>
                <div style={divider} />
                <div style={row}>
                  <div>
                    <div style={settingLabel}>In-app notifications</div>
                    <div style={settingDesc}>Show badge count on Alerts nav item</div>
                  </div>
                  <div style={toggleWrap}>
                    <div style={{ ...toggleTrack, background: "var(--accent)" }}>
                      <div style={{ ...toggleThumb, transform: "translateX(20px)" }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Appearance */}
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Appearance</div>
                  <div className="card-subtitle">UI theme and display options</div>
                </div>
              </div>
              <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div style={row}>
                  <div>
                    <div style={settingLabel}>Dark mode</div>
                    <div style={settingDesc}>Use dark theme across the platform</div>
                  </div>
                  <div style={toggleWrap} onClick={toggle}>
                    <div style={{ ...toggleTrack, background: dark ? "var(--accent)" : "var(--border)" }}>
                      <div style={{ ...toggleThumb, transform: dark ? "translateX(20px)" : "translateX(2px)" }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* System info */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">System Information</div>
              </div>
              <div className="card-body">
                {[
                  ["Platform", "TransGuard AI v1.0.0"],
                  ["Backend", "FastAPI + SQLite"],
                  ["ML Model", "CNN-Transformer (PyTorch)"],
                  ["Frontend", "React + Vite + TypeScript"],
                  ["API", "http://localhost:8000"],
                ].map(([k, v]) => (
                  <div key={k} className="info-row">
                    <span className="info-key">{k}</span>
                    <span className="info-val">{v}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

const row: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 };
const divider: React.CSSProperties = { height: 1, background: "var(--border)" };
const settingLabel: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: "var(--text-primary)", marginBottom: 3 };
const settingDesc: React.CSSProperties = { fontSize: 12, color: "var(--text-muted)" };
const toggleWrap: React.CSSProperties = { cursor: "pointer", flexShrink: 0 };
const toggleTrack: React.CSSProperties = { width: 44, height: 24, borderRadius: 12, position: "relative", transition: "background 0.2s" };
const toggleThumb: React.CSSProperties = { position: "absolute", top: 2, width: 20, height: 20, borderRadius: "50%", background: "#fff", transition: "transform 0.2s", boxShadow: "0 1px 4px rgba(0,0,0,0.3)" };
