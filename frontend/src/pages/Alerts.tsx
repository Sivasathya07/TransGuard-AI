import { useEffect, useState } from "react";
import api from "../api/client";
import Sidebar from "../components/Sidebar";
import { formatDateTime } from "../utils/time";

interface Alert {
  id: number;
  transformer_id: string;
  transformer_name: string;
  fault_type: string;
  severity: string;
  message: string;
  is_read: boolean;
  timestamp: string;
}

const SEV_COLOR: Record<string, string> = { high: "#ef4444", medium: "#f59e0b", low: "#22c55e" };

export default function Alerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  const fetchAlerts = async () => {
    try {
      const res = await api.get("/alerts/?limit=100");
      setAlerts(res.data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 30000); // 30s is enough
    return () => clearInterval(interval);
  }, []);

  const filtered = filter === "all" ? alerts : alerts.filter(a => a.severity === filter);

  return (
    <div className="app-layout">
      <Sidebar alertCount={alerts.filter(a => !a.is_read).length} />
      <div className="main-content">
        <div className="topbar">
          <div>
            <div className="topbar-title">Alerts</div>
            <div className="topbar-subtitle">All fault detections across the fleet</div>
          </div>
          <div className="topbar-right">
            <div className="live-indicator"><div className="live-dot" /> Auto-refresh 10s</div>
          </div>
        </div>

        <div className="page-content">
          {/* Summary cards */}
          <div className="stats-grid" style={{ marginBottom: 24 }}>
            {[
              { label: "Total Faults", value: alerts.length, color: "var(--accent)" },
              { label: "High Severity", value: alerts.filter(a => a.severity === "high").length, color: "#ef4444" },
              { label: "Medium Severity", value: alerts.filter(a => a.severity === "medium").length, color: "#f59e0b" },
              { label: "Low Severity", value: alerts.filter(a => a.severity === "low").length, color: "#22c55e" },
            ].map(c => (
              <div key={c.label} className="stat-card">
                <div className="stat-value" style={{ color: c.color }}>{c.value}</div>
                <div className="stat-label">{c.label}</div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">Fault Log</div>
              <div style={{ display: "flex", gap: 8 }}>
                {["all", "high", "medium", "low"].map(f => (
                  <button
                    key={f}
                    className={`btn btn-sm ${filter === f ? "btn-primary" : "btn-secondary"}`}
                    onClick={() => setFilter(f)}
                    style={{ textTransform: "capitalize" }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)" }}>Loading...</div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)" }}>
                No {filter !== "all" ? filter + " severity " : ""}alerts found. Simulate readings to generate data.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                {filtered.map((a, i) => (
                  <div
                    key={a.id}
                    className={`alert-item ${a.severity}`}
                    style={{
                      borderRadius: 0,
                      borderLeft: `3px solid ${SEV_COLOR[a.severity] || "#64748b"}`,
                      borderBottom: i < filtered.length - 1 ? "1px solid var(--border)" : "none",
                      borderTop: "none", borderRight: "none",
                      background: "transparent",
                      padding: "14px 20px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{
                        width: 8, height: 8, borderRadius: "50%",
                        background: SEV_COLOR[a.severity] || "#64748b",
                        flexShrink: 0,
                      }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 3 }}>
                          <span className="alert-fault">{a.fault_type.replace(/_/g, " ")}</span>
                          <span className={`badge ${a.severity}`} style={{ fontSize: 10 }}>{a.severity}</span>
                          <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--text-muted)" }}>
                            {formatDateTime(a.timestamp)}
                          </span>
                        </div>
                        <div className="alert-meta">
                          {a.message} · <span style={{ color: "var(--cyan)" }}>{a.transformer_name}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
