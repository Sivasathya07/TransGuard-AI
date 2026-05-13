import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import Sidebar from "../components/Sidebar";
import LiveFeed from "../components/LiveFeed";
import { formatDateTime, formatDate } from "../utils/time";
import { useAuthStore } from "../store/authStore";

interface Transformer {
  id: number;
  name: string;
  transformer_id: string;
  location: string;
  status: "normal" | "flagged" | "critical";
  flagged_for_inspection: boolean;
}

interface Alert {
  id: number;
  transformer_id: number;
  fault_type: string;
  severity: string;
  message: string;
  is_read: boolean;
  timestamp: string;
}

const STATUS_COLOR: Record<string, string> = { normal: "#22c55e", flagged: "#f59e0b", critical: "#ef4444" };
const SEV_COLOR: Record<string, string> = { low: "#22c55e", medium: "#f59e0b", high: "#ef4444" };

export default function Dashboard() {
  const [transformers, setTransformers] = useState<Transformer[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const role = useAuthStore((s) => s.role);
  const isOperator = role === "admin" || role === "operator";

  const fetchData = async () => {
    try {
      const [tRes, aRes] = await Promise.all([
        api.get("/transformers/"),
        api.get("/alerts/"),
      ]);
      setTransformers(tRes.data);
      setAlerts(aRes.data);
    } catch (err: any) {
      if (err?.response?.status !== 401) {
        console.error("Dashboard fetch error:", err?.response?.status, err?.message);
      }
    }
    setLoading(false);
  };

  // WS live update — patch statuses instantly without full refetch
  const handleLiveUpdate = (readings: any[]) => {
    setTransformers((prev) =>
      prev.map((t) => {
        const match = readings.find((r: any) => r.transformer_id === t.id);
        return match ? { ...t, status: match.status } : t;
      })
    );
    // Don't re-fetch alerts on every WS tick — let the 60s interval handle it
  };

  useEffect(() => {
    fetchData();
    const iv = setInterval(fetchData, 60000); // poll every 60s — WS handles live updates
    return () => clearInterval(iv);
  }, []);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const unread = alerts.filter((a) => !a.is_read).length;
  const critical = transformers.filter((t) => t.status === "critical").length;
  const flagged = transformers.filter((t) => t.status === "flagged").length;
  const normal = transformers.filter((t) => t.status === "normal").length;

  const filtered = transformers.filter((t) => {
    const matchSearch = t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.transformer_id.toLowerCase().includes(search.toLowerCase()) ||
      (t.location || "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || t.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="app-layout">
      <Sidebar alertCount={unread} />
      <div className="main-content">
        <div className="topbar">
          <div>
            <div className="topbar-title">Dashboard</div>
            <div className="topbar-subtitle">
              Fleet overview · {formatDate(new Date().toISOString())}
            </div>
          </div>
          <div className="topbar-right">
            {unread > 0 && (
              <button className="btn btn-danger btn-sm" onClick={() => navigate("/alerts")}>
                {unread} unread alert{unread > 1 ? "s" : ""}
              </button>
            )}
            <div className="live-indicator"><div className="live-dot" /> Auto-predict · 5s</div>
          </div>
        </div>

        <div className="page-content">
          {/* KPI Cards */}
          <div className="stats-grid">
            <div className="stat-card green">
              <div className="stat-value">{transformers.length}</div>
              <div className="stat-label">Total Transformers</div>
            </div>
            <div className="stat-card green">
              <div className="stat-value" style={{ color: "var(--green)" }}>{normal}</div>
              <div className="stat-label">Normal</div>
            </div>
            <div className="stat-card amber">
              <div className="stat-value" style={{ color: "var(--amber)" }}>{flagged}</div>
              <div className="stat-label">Flagged</div>
            </div>
            <div className="stat-card red">
              <div className="stat-value" style={{ color: "var(--red)" }}>{critical}</div>
              <div className="stat-label">Critical</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{alerts.length}</div>
              <div className="stat-label">Total Alerts</div>
            </div>
          </div>

          {/* Main grid: table + live feed */}
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20, marginBottom: 20 }}>
            {/* Transformers table */}
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Monitored Transformers</div>
                  <div className="card-subtitle">{filtered.length} of {transformers.length} units · live</div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    placeholder="Search..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    style={{
                      background: "var(--bg-surface)", border: "1px solid var(--border)",
                      borderRadius: 6, padding: "5px 10px", color: "var(--text-primary)",
                      fontSize: 12, outline: "none", width: 130,
                    }}
                  />
                  <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                    className="form-select" style={{ fontSize: 12, padding: "5px 8px" }}>
                    <option value="all">All</option>
                    <option value="normal">Normal</option>
                    <option value="flagged">Flagged</option>
                    <option value="critical">Critical</option>
                  </select>
                  <button className="btn btn-primary btn-sm" onClick={() => navigate("/analytics")}>Analytics →</button>
                </div>
              </div>
              {loading ? (
                <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)" }}>
                  <div className="spinner" style={{ margin: "0 auto 12px", width: 24, height: 24, borderWidth: 3 }} />
                  Loading...
                </div>
              ) : transformers.length === 0 ? (
                <div style={{ padding: 48, textAlign: "center", color: "var(--text-muted)" }}>
                  <div style={{ fontWeight: 600, marginBottom: 6, color: "var(--text-secondary)" }}>No transformers found</div>
                  <div style={{ fontSize: 12 }}>Check backend is running at localhost:8000</div>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>ID</th>
                      <th>Location</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((t) => (
                      <tr key={t.id}
                        style={{ cursor: isOperator ? "pointer" : "default" }}
                        onClick={() => isOperator && navigate(`/transformer/${t.id}`)}>
                        <td style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{
                              width: 8, height: 8, borderRadius: "50%",
                              background: STATUS_COLOR[t.status],
                              boxShadow: t.status === "critical" ? `0 0 8px ${STATUS_COLOR[t.status]}` : "none",
                              animation: t.status === "critical" ? "pulse-dot 1s infinite" : "none",
                            }} />
                            {t.name}
                          </div>
                        </td>
                        <td><code>{t.transformer_id}</code></td>
                        <td>{t.location || "—"}</td>
                        <td>
                          <span className={`badge ${t.status}`}>
                            <span className="badge-dot" />{t.status}
                          </span>
                        </td>
                        <td>
                          {isOperator ? (
                            <button className="btn btn-secondary btn-sm"
                              onClick={(e) => { e.stopPropagation(); navigate(`/transformer/${t.id}`); }}>
                              View →
                            </button>
                          ) : (
                            <span style={{ fontSize: 11, color: "var(--text-muted)" }}>—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {filtered.length === 0 && (
                      <tr><td colSpan={5} style={{ textAlign: "center", color: "var(--text-muted)", padding: 24 }}>
                        No transformers match your search
                      </td></tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>

            {/* Live prediction feed */}
            <LiveFeed onUpdate={handleLiveUpdate} />
          </div>

          {/* Recent alerts + quick access */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
            {/* Alerts */}
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Recent Alerts</div>
                  <div className="card-subtitle">{unread} unread · auto-updates</div>
                </div>
                {alerts.length > 0 && (
                  <button className="btn btn-secondary btn-sm" onClick={() => navigate("/alerts")}>All →</button>
                )}
              </div>
              <div style={{ maxHeight: 300, overflowY: "auto" }}>
                {alerts.length === 0 ? (
                  <div style={{ padding: 32, textAlign: "center", color: "var(--text-muted)" }}>
                    <div style={{ fontSize: 13 }}>No alerts — fleet is healthy</div>
                  </div>
                ) : (
                  alerts.slice(0, 10).map((a) => (
                    <div key={a.id} style={{
                      padding: "10px 16px", borderBottom: "1px solid var(--border)",
                      borderLeft: `3px solid ${SEV_COLOR[a.severity] || "#64748b"}`,
                    }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                        <span style={{ width: 6, height: 6, borderRadius: "50%", background: SEV_COLOR[a.severity] || "#64748b", flexShrink: 0 }} />
                        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)", textTransform: "capitalize" }}>
                          {a.fault_type.replace(/_/g, " ")}
                        </span>
                        <span className={`badge ${a.severity}`} style={{ fontSize: 10, marginLeft: "auto" }}>{a.severity}</span>
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", paddingLeft: 14 }}>
                        {formatDateTime(a.timestamp)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Quick access cards */}
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", marginBottom: 12 }}>Quick Access</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {transformers.slice(0, 20).map((t) => (
                  <div key={t.id} className={`transformer-card ${t.status}`}
                    onClick={() => navigate(`/transformer/${t.id}`)}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                      <span className={`badge ${t.status}`} style={{ fontSize: 10 }}>
                        <span className="badge-dot" />{t.status}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-primary)", marginBottom: 2 }}>{t.name}</div>
                    <div style={{ fontSize: 10, color: "var(--cyan)", fontFamily: "monospace" }}>{t.transformer_id}</div>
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
