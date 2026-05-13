import { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import api from "../api/client";
import Sidebar from "../components/Sidebar";
import { useNavigate } from "react-router-dom";

interface Transformer {
  id: number;
  name: string;
  transformer_id: string;
  location: string;
  latitude: number;
  longitude: number;
  status: "normal" | "flagged" | "critical";
  flagged_for_inspection: boolean;
}

const STATUS_COLOR: Record<string, string> = {
  normal: "#22c55e",
  flagged: "#f59e0b",
  critical: "#ef4444",
};

function FitBounds({ transformers }: { transformers: Transformer[] }) {
  const map = useMap();
  useEffect(() => {
    if (transformers.length > 0) {
      const valid = transformers.filter(t => t.latitude && t.longitude);
      if (valid.length > 0) {
        const bounds = valid.map(t => [t.latitude, t.longitude] as [number, number]);
        map.fitBounds(bounds, { padding: [40, 40] });
      }
    }
  }, [transformers]);
  return null;
}

export default function MapView() {
  const [transformers, setTransformers] = useState<Transformer[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/transformers/").then(r => {
      setTransformers(r.data);
      setLoading(false);
    }).catch(() => setLoading(false));

    const iv = setInterval(() => {
      api.get("/transformers/").then(r => setTransformers(r.data)).catch(() => {});
    }, 10000);
    return () => clearInterval(iv);
  }, []);

  const filtered = filter === "all" ? transformers : transformers.filter(t => t.status === filter);
  const valid = filtered.filter(t => t.latitude && t.longitude);

  const counts = {
    normal: transformers.filter(t => t.status === "normal").length,
    flagged: transformers.filter(t => t.status === "flagged").length,
    critical: transformers.filter(t => t.status === "critical").length,
  };

  return (
    <div className="app-layout">
      <Sidebar alertCount={transformers.filter(t => t.status !== "normal").length} />
      <div className="main-content">
        <div className="topbar">
          <div>
            <div className="topbar-title">Map View</div>
            <div className="topbar-subtitle">Tamil Nadu transformer locations · real-time status</div>
          </div>
          <div className="topbar-right">
            {["all", "normal", "flagged", "critical"].map(f => (
              <button
                key={f}
                className={`btn btn-sm ${filter === f ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setFilter(f)}
                style={{ textTransform: "capitalize" }}
              >
                {f === "all" ? `All (${transformers.length})` :
                 f === "normal" ? `Normal (${counts.normal})` :
                 f === "flagged" ? `Flagged (${counts.flagged})` :
                 `Critical (${counts.critical})`}
              </button>
            ))}
            <div className="live-indicator"><div className="live-dot" /> Live · 10s</div>
          </div>
        </div>

        <div className="page-content" style={{ padding: 0, display: "flex", flexDirection: "column", height: "calc(100vh - 60px)" }}>
          {/* Legend */}
          <div style={{
            display: "flex", gap: 20, padding: "12px 24px",
            background: "var(--bg-surface)", borderBottom: "1px solid var(--border)",
            alignItems: "center", flexWrap: "wrap",
          }}>
            {[
              { color: "#22c55e", label: "Normal", count: counts.normal },
              { color: "#f59e0b", label: "Flagged", count: counts.flagged },
              { color: "#ef4444", label: "Critical", count: counts.critical },
            ].map(l => (
              <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{
                  width: 12, height: 12, borderRadius: "50%",
                  background: l.color, boxShadow: `0 0 6px ${l.color}`,
                }} />
                <span style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 500 }}>
                  {l.label} <span style={{ color: l.color, fontWeight: 700 }}>{l.count}</span>
                </span>
              </div>
            ))}
            <div style={{ marginLeft: "auto", fontSize: 12, color: "var(--text-muted)" }}>
              Showing {valid.length} of {transformers.length} transformers
            </div>
          </div>

          {/* Map */}
          {loading ? (
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", gap: 12 }}>
              <div className="spinner" style={{ width: 24, height: 24, borderWidth: 3 }} />
              Loading map...
            </div>
          ) : (
            <div style={{ flex: 1, position: "relative" }}>
              <MapContainer
                center={[10.8505, 78.6677]}
                zoom={7}
                style={{ height: "100%", width: "100%", background: "#0d1b2e" }}
                zoomControl={true}
              >
                <TileLayer
                  url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                  attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                />
                <FitBounds transformers={valid} />
                {valid.map(t => (
                  <CircleMarker
                    key={t.id}
                    center={[t.latitude, t.longitude]}
                    radius={t.status === "critical" ? 12 : t.status === "flagged" ? 10 : 8}
                    pathOptions={{
                      color: STATUS_COLOR[t.status],
                      fillColor: STATUS_COLOR[t.status],
                      fillOpacity: 0.85,
                      weight: t.status === "critical" ? 3 : 2,
                    }}
                  >
                    <Popup>
                      <div style={{
                        background: "#112240", color: "#e2e8f0",
                        borderRadius: 8, padding: "12px 14px",
                        minWidth: 200, fontFamily: "system-ui, sans-serif",
                      }}>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>{t.name}</div>
                        <div style={{ fontSize: 12, color: "#8ba3c0", marginBottom: 4 }}>{t.location}</div>
                        <div style={{ fontSize: 11, color: "#22d3ee", fontFamily: "monospace", marginBottom: 8 }}>{t.transformer_id}</div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
                          <div style={{ width: 8, height: 8, borderRadius: "50%", background: STATUS_COLOR[t.status] }} />
                          <span style={{ fontSize: 12, color: STATUS_COLOR[t.status], fontWeight: 600, textTransform: "capitalize" }}>
                            {t.status}
                          </span>
                          {t.flagged_for_inspection && (
                            <span style={{ fontSize: 11, color: "#f59e0b", marginLeft: 4 }}>· Flagged</span>
                          )}
                        </div>
                        <div style={{ fontSize: 11, color: "#4a6580", marginBottom: 10 }}>
                          {t.latitude.toFixed(4)}°N, {t.longitude.toFixed(4)}°E
                        </div>
                        <button
                          onClick={() => navigate(`/transformer/${t.id}`)}
                          style={{
                            background: "#3b82f6", color: "#fff", border: "none",
                            borderRadius: 6, padding: "6px 12px", fontSize: 12,
                            fontWeight: 600, cursor: "pointer", width: "100%",
                          }}
                        >
                          View Details →
                        </button>
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}
              </MapContainer>

              {/* Fault alert overlay */}
              {counts.critical > 0 && (
                <div style={{
                  position: "absolute", top: 16, right: 16, zIndex: 1000,
                  background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.4)",
                  borderRadius: 10, padding: "12px 16px", backdropFilter: "blur(8px)",
                  maxWidth: 220,
                }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#ef4444", marginBottom: 4 }}>
                    {counts.critical} Critical Fault{counts.critical > 1 ? "s" : ""} Detected
                  </div>
                  <div style={{ fontSize: 11, color: "#94a3b8" }}>
                    Click red markers for details
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
