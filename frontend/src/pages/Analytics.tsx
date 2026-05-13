import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import api from "../api/client";
import Sidebar from "../components/Sidebar";

const COLORS = ["#22c55e", "#f59e0b", "#ef4444", "#a78bfa"];
const FAULT_LABELS: Record<string, string> = {
  normal: "Normal",
  winding_deformation: "Winding Deformation",
  insulation_degradation: "Insulation Degradation",
  core_fault: "Core Fault",
};

export default function Analytics() {
  const [stats, setStats] = useState<any>(null);
  const [alertStats, setAlertStats] = useState<any>(null);
  const [transformers, setTransformers] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.get("/transformers/stats"),
      api.get("/alerts/stats"),
      api.get("/transformers/"),
    ]).then(([s, a, t]) => {
      setStats(s.data);
      setAlertStats(a.data);
      setTransformers(t.data);
    }).catch(() => {});
  }, []);

  const statusData = stats ? [
    { name: "Normal", value: stats.normal, color: "#22c55e" },
    { name: "Flagged", value: stats.flagged, color: "#f59e0b" },
    { name: "Critical", value: stats.critical, color: "#ef4444" },
  ] : [];

  const faultData = alertStats ? [
    { name: "High", value: alertStats.high, fill: "#ef4444" },
    { name: "Medium", value: alertStats.medium, fill: "#f59e0b" },
    { name: "Low", value: alertStats.low, fill: "#22c55e" },
  ] : [];

  const healthScore = stats?.health_score ?? 100;
  const healthColor = healthScore > 80 ? "#22c55e" : healthScore > 50 ? "#f59e0b" : "#ef4444";

  return (
    <div className="app-layout">
      <Sidebar alertCount={alertStats?.total ?? 0} />
      <div className="main-content">
        <div className="topbar">
          <div>
            <div className="topbar-title">Analytics</div>
            <div className="topbar-subtitle">Fleet health overview and fault statistics</div>
          </div>
          <div className="topbar-right">
            <div className="live-indicator"><div className="live-dot" /> Live</div>
          </div>
        </div>

        <div className="page-content">
          {/* KPI row */}
          <div className="stats-grid" style={{ marginBottom: 24 }}>
            <div className="stat-card green">
              <div className="stat-icon green"></div>
              <div className="stat-value">{stats?.total_readings ?? "—"}</div>
              <div className="stat-label">Total Readings</div>
            </div>
            <div className="stat-card red">
              <div className="stat-icon red"></div>
              <div className="stat-value">{stats?.fault_readings ?? "—"}</div>
              <div className="stat-label">Fault Readings</div>
            </div>
            <div className="stat-card amber">
              <div className="stat-icon amber"></div>
              <div className="stat-value">{alertStats?.total ?? "—"}</div>
              <div className="stat-label">Total Alerts</div>
            </div>
            <div className="stat-card" style={{ borderTop: `2px solid ${healthColor}` }}>
              <div className="stat-icon blue"></div>
              <div className="stat-value" style={{ color: healthColor }}>{healthScore}%</div>
              <div className="stat-label">Fleet Health Score</div>
            </div>
          </div>

          <div className="grid-2" style={{ marginBottom: 24 }}>
            {/* Transformer status pie */}
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Transformer Status Distribution</div>
                  <div className="card-subtitle">Current status across all units</div>
                </div>
              </div>
              <div className="card-body" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                {statusData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie data={statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4} dataKey="value">
                        {statusData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ background: "#112240", border: "1px solid #1e3a5f", color: "#e2e8f0", borderRadius: 8 }} />
                      <Legend formatter={(v) => <span style={{ color: "#8ba3c0", fontSize: 12 }}>{v}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : <p style={{ color: "var(--text-muted)", fontSize: 13 }}>No data yet</p>}
              </div>
            </div>

            {/* Fault severity bar */}
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Fault Severity Breakdown</div>
                  <div className="card-subtitle">Alerts by severity level</div>
                </div>
              </div>
              <div className="card-body">
                {faultData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={faultData} barSize={40}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: "#8ba3c0", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "#8ba3c0", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ background: "#112240", border: "1px solid #1e3a5f", color: "#e2e8f0", borderRadius: 8 }} />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                        {faultData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p style={{ color: "var(--text-muted)", fontSize: 13 }}>No fault data yet. Simulate readings to generate data.</p>}
              </div>
            </div>
          </div>

          {/* Per-transformer health table */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Per-Transformer Health Summary</div>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  {["Transformer", "ID", "Location", "Status", "Flagged", "Action"].map(h => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {transformers.map(t => (
                  <tr key={t.id} style={{ cursor: "pointer" }} onClick={() => navigate(`/transformer/${t.id}`)}>
                    <td style={{ color: "var(--text-primary)", fontWeight: 500 }}>{t.name}</td>
                    <td><code>{t.transformer_id}</code></td>
                    <td>{t.location || "—"}</td>
                    <td><span className={`badge ${t.status}`}><span className="badge-dot" />{t.status}</span></td>
                    <td>{t.flagged_for_inspection ? <span style={{ color: "#f59e0b" }}>🚩 Yes</span> : <span style={{ color: "var(--text-muted)" }}>No</span>}</td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/transformer/${t.id}`); }}>
                        View →
                      </button>
                    </td>
                  </tr>
                ))}
                {transformers.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)", padding: 32 }}>No transformers found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
