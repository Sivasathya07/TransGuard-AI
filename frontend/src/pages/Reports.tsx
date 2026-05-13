import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from "recharts";
import api from "../api/client";
import Sidebar from "../components/Sidebar";
import { formatDateTime } from "../utils/time";

export default function Reports() {
  const [transformers, setTransformers] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [alertStats, setAlertStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.get("/transformers/"),
      api.get("/transformers/stats"),
      api.get("/alerts/stats"),
    ]).then(([t, s, a]) => {
      setTransformers(t.data);
      setStats(s.data);
      setAlertStats(a.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const statusData = stats ? [
    { name: "Normal", value: stats.normal, color: "#22c55e" },
    { name: "Flagged", value: stats.flagged, color: "#f59e0b" },
    { name: "Critical", value: stats.critical, color: "#ef4444" },
  ] : [];

  const severityData = alertStats ? [
    { name: "High", value: alertStats.high, fill: "#ef4444" },
    { name: "Medium", value: alertStats.medium, fill: "#f59e0b" },
    { name: "Low", value: alertStats.low, fill: "#22c55e" },
  ] : [];

  const healthScore = stats?.health_score ?? 100;
  const healthColor = healthScore > 80 ? "#22c55e" : healthScore > 50 ? "#f59e0b" : "#ef4444";

  const exportCSV = () => {
    const rows = [
      ["Name", "ID", "Location", "Status", "Flagged"],
      ...transformers.map(t => [t.name, t.transformer_id, t.location || "—", t.status, t.flagged_for_inspection ? "Yes" : "No"]),
    ];
    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `transformer-report-${new Date().toISOString().slice(0,10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <div className="topbar">
          <div>
            <div className="topbar-title">Reports</div>
            <div className="topbar-subtitle">Fleet summary and exportable data</div>
          </div>
          <div className="topbar-right">
            <button className="btn btn-secondary" onClick={exportCSV}>Export CSV</button>
            <button className="btn btn-primary" onClick={() => window.print()}>Print Report</button>
          </div>
        </div>

        <div className="page-content">
          {loading ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300, gap: 12, color: "var(--text-muted)" }}>
              <div className="spinner" style={{ width: 24, height: 24, borderWidth: 3 }} /> Loading report...
            </div>
          ) : (
            <>
              {/* Summary KPIs */}
              <div className="stats-grid" style={{ marginBottom: 20 }}>
                <div className="stat-card green">
                  <div className="stat-value">{stats?.total ?? 0}</div>
                  <div className="stat-label">Total Transformers</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{stats?.total_readings ?? 0}</div>
                  <div className="stat-label">Total Readings</div>
                </div>
                <div className="stat-card red">
                  <div className="stat-value">{stats?.fault_readings ?? 0}</div>
                  <div className="stat-label">Fault Readings</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value" style={{ color: healthColor }}>{healthScore}%</div>
                  <div className="stat-label">Fleet Health</div>
                </div>
              </div>

              {/* Charts */}
              <div className="grid-2" style={{ marginBottom: 20 }}>
                <div className="card">
                  <div className="card-header">
                    <div className="card-title">Transformer Status Distribution</div>
                  </div>
                  <div className="card-body" style={{ display: "flex", justifyContent: "center" }}>
                    {statusData.some(d => d.value > 0) ? (
                      <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                          <Pie data={statusData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4} dataKey="value">
                            {statusData.map((e, i) => <Cell key={i} fill={e.color} />)}
                          </Pie>
                          <Tooltip contentStyle={{ background: "#112240", border: "1px solid #1e3a5f", color: "#e2e8f0", borderRadius: 8 }} />
                          <Legend formatter={(v) => <span style={{ color: "#8ba3c0", fontSize: 12 }}>{v}</span>} />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : <div style={{ color: "var(--text-muted)", fontSize: 13, padding: 40 }}>No data yet</div>}
                  </div>
                </div>

                <div className="card">
                  <div className="card-header">
                    <div className="card-title">Fault Severity Breakdown</div>
                  </div>
                  <div className="card-body">
                    {severityData.some(d => d.value > 0) ? (
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={severityData} barSize={44}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
                          <XAxis dataKey="name" tick={{ fill: "#8ba3c0", fontSize: 12 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fill: "#8ba3c0", fontSize: 11 }} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={{ background: "#112240", border: "1px solid #1e3a5f", color: "#e2e8f0", borderRadius: 8 }} />
                          <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                            {severityData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    ) : <div style={{ color: "var(--text-muted)", fontSize: 13, padding: 40, textAlign: "center" }}>No fault data yet — simulate readings to generate</div>}
                  </div>
                </div>
              </div>

              {/* Transformer table */}
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Full Fleet Report</div>
                  <div className="card-subtitle">Generated {formatDateTime(new Date().toISOString())}</div>
                </div>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Name</th>
                      <th>Transformer ID</th>
                      <th>Location</th>
                      <th>Status</th>
                      <th>Flagged</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transformers.map((t, i) => (
                      <tr key={t.id}>
                        <td style={{ color: "var(--text-muted)" }}>{i + 1}</td>
                        <td style={{ color: "var(--text-primary)", fontWeight: 600 }}>{t.name}</td>
                        <td><code>{t.transformer_id}</code></td>
                        <td>{t.location || "—"}</td>
                        <td><span className={`badge ${t.status}`}><span className="badge-dot" />{t.status}</span></td>
                        <td>{t.flagged_for_inspection
                          ? <span style={{ color: "var(--amber)", fontSize: 12 }}>Yes</span>
                          : <span style={{ color: "var(--text-muted)", fontSize: 12 }}>No</span>}
                        </td>
                        <td>
                          <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/transformer/${t.id}`)}>
                            View →
                          </button>
                        </td>
                      </tr>
                    ))}
                    {transformers.length === 0 && (
                      <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--text-muted)", padding: 32 }}>No transformers found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
