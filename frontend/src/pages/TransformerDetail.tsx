import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, AreaChart, Area,
} from "recharts";
import api from "../api/client";
import Sidebar from "../components/Sidebar";
import { formatDateTime, formatShortTime, formatTime } from "../utils/time";
import { useAuthStore } from "../store/authStore";

interface Reading {
  id: number;
  frequency_data: { frequencies: number[]; magnitudes: number[] };
  prediction: string;
  confidence: number;
  severity: string | null;
  timestamp: string;
}

interface TransformerInfo {
  id: number;
  name: string;
  transformer_id: string;
  location: string;
  status: string;
  flagged_for_inspection: boolean;
  alert_threshold: string | number;
}

const STATUS_COLOR: Record<string, string> = { normal: "#22c55e", flagged: "#f59e0b", critical: "#ef4444" };
const SEV_COLOR: Record<string, string> = { high: "#ef4444", medium: "#f59e0b", low: "#22c55e" };

export default function TransformerDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const role = useAuthStore((s) => s.role);
  const isAdmin = role === "admin";
  const [info, setInfo] = useState<TransformerInfo | null>(null);
  const [latest, setLatest] = useState<Reading | null>(null);
  const [history, setHistory] = useState<Reading[]>([]);
  const [simulating, setSimulating] = useState(false);
  const [alertCount, setAlertCount] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);

  const fetchAll = async () => {
    try {
      const [infoRes, histRes, alertRes] = await Promise.all([
        api.get(`/transformers/by-id/${id}`),
        api.get(`/readings/${id}/history?limit=30`),
        api.get("/alerts/"),
      ]);
      setInfo(infoRes.data);
      const hist = [...histRes.data].reverse();
      setHistory(hist);
      if (hist.length > 0) setLatest(hist[hist.length - 1]);
      setAlertCount(alertRes.data.filter((a: any) => !a.is_read).length);
    } catch (err) {
      console.error("Failed to fetch transformer data", err);
    }
  };

  useEffect(() => {
    fetchAll();
    let ws: WebSocket;
    try {
      ws = new WebSocket("ws://localhost:8000/ws");
      wsRef.current = ws;
      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.transformer_id === Number(id)) fetchAll();
        } catch {}
      };
      ws.onerror = () => {};
    } catch {}
    return () => { try { ws?.close(); } catch {} };
  }, [id]);

  const simulate = async () => {
    setSimulating(true);
    try {
      await api.post(`/readings/simulate/${id}`);
      await fetchAll();
    } finally {
      setSimulating(false);
    }
  };

  const toggleFlag = async () => {
    if (!info) return;
    await api.patch(`/transformers/by-id/${id}`, { flagged_for_inspection: !info.flagged_for_inspection });
    fetchAll();
  };

  // Downsample frequency chart
  const chartData = latest
    ? latest.frequency_data.frequencies
        .map((f, i) => ({ freq: Math.round(f), magnitude: parseFloat(latest.frequency_data.magnitudes[i].toFixed(2)) }))
        .filter((_, i) => i % 5 === 0)
    : [];

  // Trend data
  const trendData = history.map((r) => ({
    time: formatShortTime(r.timestamp),
    confidence: parseFloat((r.confidence * 100).toFixed(1)),
    fault: r.prediction !== "normal" ? 100 : 0,
  }));

  const isFault = latest && latest.prediction !== "normal";
  const statusColor = info ? STATUS_COLOR[info.status] || "#64748b" : "#64748b";

  if (!info) {
    return (
      <div className="app-layout">
        <Sidebar alertCount={0} />
        <div className="main-content">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", flexDirection: "column", gap: 16 }}>
            <div className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
            <div style={{ color: "var(--text-muted)", fontSize: 14 }}>Loading transformer data...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <Sidebar alertCount={alertCount} />
      <div className="main-content">
        {/* Topbar */}
        <div className="topbar">
          <button
            style={{ background: "none", border: "none", color: "var(--accent)", cursor: "pointer", fontSize: 13, fontWeight: 600, marginRight: 8 }}
            onClick={() => navigate("/dashboard")}
          >
            ← Dashboard
          </button>
          <div style={{ width: 1, height: 20, background: "var(--border)", margin: "0 8px" }} />
          <div>
            <div className="topbar-title">{info.name}</div>
            <div className="topbar-subtitle">{info.transformer_id} · {info.location || "No location"}</div>
          </div>
          <div className="topbar-right">
            <span className={`badge ${info.status}`} style={{ fontSize: 12 }}>
              <span className="badge-dot" style={{ boxShadow: `0 0 6px ${statusColor}` }} />
              {info.status}
            </span>
            {isAdmin && (
              <button
                className={`btn btn-sm ${info.flagged_for_inspection ? "btn-amber" : "btn-secondary"}`}
                onClick={toggleFlag}
              >
                {info.flagged_for_inspection ? "Flagged" : "Flag for Inspection"}
              </button>
            )}
            {isAdmin && (
              <button
                className="btn btn-primary btn-sm"
                onClick={simulate}
                disabled={simulating}
                style={{ minWidth: 140 }}
              >
                {simulating ? <><span className="spinner" /> Simulating...</> : "Simulate Reading"}
              </button>
            )}
          </div>
        </div>

        <div className="page-content">
          {/* Fault alert banner */}
          {isFault && (
            <div className={`fault-banner ${latest.severity === "high" ? "" : "medium"}`} style={{ marginBottom: 20, animation: "slide-in 0.3s ease" }}>
              <div>
                <div style={{ fontWeight: 700, color: "#fef3c7", fontSize: 14, marginBottom: 4 }}>
                  Fault Detected: {latest.prediction.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                </div>
                <div style={{ fontSize: 13, color: "#94a3b8" }}>
                  Severity: <span style={{ color: SEV_COLOR[latest.severity || "low"], fontWeight: 600 }}>{latest.severity}</span>
                  &nbsp;·&nbsp; Confidence: <span style={{ color: "#e2e8f0", fontWeight: 600 }}>{(latest.confidence * 100).toFixed(1)}%</span>
                  &nbsp;·&nbsp; Detected at {formatTime(latest.timestamp)}
                </div>
              </div>
            </div>
          )}

          {/* Info cards */}
          <div className="stats-grid" style={{ marginBottom: 20 }}>
            <div className="stat-card">
              <div className="stat-icon blue">📍</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)" }}>{info.location || "—"}</div>
              <div className="stat-label">Location</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon blue">📈</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)" }}>{history.length}</div>
              <div className="stat-label">Total Readings</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon red">⚠️</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "var(--red)" }}>
                {history.filter((r) => r.prediction !== "normal").length}
              </div>
              <div className="stat-label">Fault Readings</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon green">💚</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: history.length > 0 ? "var(--green)" : "var(--text-muted)" }}>
                {history.length > 0
                  ? `${Math.round((history.filter((r) => r.prediction === "normal").length / history.length) * 100)}%`
                  : "—"}
              </div>
              <div className="stat-label">Health Score</div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid-2" style={{ marginBottom: 20 }}>
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Frequency Response Spectrum</div>
                  <div className="card-subtitle">Latest reading · {chartData.length} data points</div>
                </div>
                {latest && (
                  <span className={`badge ${isFault ? (latest.severity || "low") : "normal"}`}>
                    {isFault ? latest.prediction.replace(/_/g, " ") : "Normal"}
                  </span>
                )}
              </div>
              <div className="card-body">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={240}>
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="freqGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={isFault ? "#ef4444" : "#3b82f6"} stopOpacity={0.3} />
                          <stop offset="95%" stopColor={isFault ? "#ef4444" : "#3b82f6"} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,58,95,0.5)" />
                      <XAxis dataKey="freq" tick={{ fill: "#4a6580", fontSize: 10 }} tickFormatter={(v) => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                      <YAxis tick={{ fill: "#4a6580", fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{ background: "#112240", border: "1px solid #1e3a5f", color: "#e2e8f0", borderRadius: 8, fontSize: 12 }}
                        formatter={(v: any) => [`${v} dB`, "Magnitude"]}
                        labelFormatter={(l) => `${l} Hz`}
                      />
                      <Area type="monotone" dataKey="magnitude" stroke={isFault ? "#ef4444" : "#3b82f6"} fill="url(#freqGrad)" strokeWidth={2} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ height: 240, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", gap: 10 }}>
                    <div style={{ fontSize: 32 }}>📡</div>
                    <div style={{ fontSize: 13 }}>No readings yet</div>
                    <button className="btn btn-primary btn-sm" onClick={simulate} disabled={simulating}>
                      {simulating ? "Simulating..." : "▶ Simulate First Reading"}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Confidence Trend</div>
                  <div className="card-subtitle">Last {trendData.length} readings</div>
                </div>
              </div>
              <div className="card-body">
                {trendData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={240}>
                    <LineChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,58,95,0.5)" />
                      <XAxis dataKey="time" tick={{ fill: "#4a6580", fontSize: 10 }} />
                      <YAxis domain={[0, 100]} tick={{ fill: "#4a6580", fontSize: 10 }} />
                      <Tooltip contentStyle={{ background: "#112240", border: "1px solid #1e3a5f", color: "#e2e8f0", borderRadius: 8, fontSize: 12 }} />
                      <ReferenceLine y={80} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: "Alert", fill: "#f59e0b", fontSize: 10 }} />
                      <Line type="monotone" dataKey="confidence" stroke="#a78bfa" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ height: 240, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", fontSize: 13 }}>
                    No history yet
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* History table */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Reading History</div>
              <div className="card-subtitle">{history.length} records</div>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Timestamp</th>
                  <th>Prediction</th>
                  <th>Confidence</th>
                  <th>Severity</th>
                </tr>
              </thead>
              <tbody>
                {[...history].reverse().map((r, i) => (
                  <tr key={r.id}>
                    <td style={{ color: "var(--text-muted)", fontSize: 11 }}>{history.length - i}</td>
                    <td>{formatDateTime(r.timestamp)}</td>
                    <td>
                      <span style={{ color: r.prediction === "normal" ? "var(--green)" : "var(--red)", fontWeight: 600, textTransform: "capitalize" }}>
                        {r.prediction === "normal" ? "✓ Normal" : `⚠ ${r.prediction.replace(/_/g, " ")}`}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div className="health-bar-wrap" style={{ width: 60 }}>
                          <div className="health-bar" style={{
                            width: `${(r.confidence * 100).toFixed(0)}%`,
                            background: r.confidence > 0.8 ? "var(--red)" : r.confidence > 0.5 ? "var(--amber)" : "var(--green)",
                          }} />
                        </div>
                        <span style={{ fontSize: 12 }}>{(r.confidence * 100).toFixed(1)}%</span>
                      </div>
                    </td>
                    <td>
                      {r.severity ? (
                        <span className={`badge ${r.severity}`}>{r.severity}</span>
                      ) : (
                        <span style={{ color: "var(--text-muted)", fontSize: 12 }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
                {history.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", color: "var(--text-muted)", padding: 32 }}>
                      No readings yet — click "Simulate Reading" to generate data
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
