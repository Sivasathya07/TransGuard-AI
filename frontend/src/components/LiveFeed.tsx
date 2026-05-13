import { useEffect, useRef, useState } from "react";
import { formatTime } from "../utils/time";

interface LiveReading {
  transformer_id: number;
  transformer_name: string;
  transformer_ref: string;
  fault_type: string;
  confidence: number;
  severity: number;
  is_anomaly: boolean;
  status: string;
  true_label: string;
  ts: number;
}

interface Props {
  onUpdate?: (readings: LiveReading[]) => void;
}

const STATUS_COLOR: Record<string, string> = {
  normal: "#22c55e",
  flagged: "#f59e0b",
  critical: "#ef4444",
};

export default function LiveFeed({ onUpdate }: Props) {
  const [feed, setFeed] = useState<LiveReading[]>([]);
  const [connected, setConnected] = useState(false);
  const [lastTick, setLastTick] = useState<string>("");
  const wsRef = useRef<WebSocket | null>(null);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ws: WebSocket;
    let retryTimer: ReturnType<typeof setTimeout>;

    const connect = () => {
      try {
        ws = new WebSocket("ws://localhost:8000/ws");
        wsRef.current = ws;

        ws.onopen = () => setConnected(true);
        ws.onclose = () => {
          setConnected(false);
          retryTimer = setTimeout(connect, 3000); // auto-reconnect
        };
        ws.onerror = () => setConnected(false);

        ws.onmessage = (e) => {
          try {
            const msg = JSON.parse(e.data);
            if (msg.type === "realtime_update" && msg.readings) {
              const stamped: LiveReading[] = msg.readings.map((r: any) => ({
                ...r,
                ts: Date.now(),
              }));
              setFeed((prev) => [...stamped, ...prev].slice(0, 50));
              setLastTick(formatTime(new Date().toISOString()));
              onUpdate?.(stamped);
            }
          } catch {}
        };
      } catch {}
    };

    connect();
    return () => {
      clearTimeout(retryTimer);
      try { ws?.close(); } catch {}
    };
  }, []);

  // Auto-scroll to top on new entries
  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = 0;
  }, [feed.length]);

  return (
    <div className="card" style={{ height: "100%" }}>
      <div className="card-header">
        <div>
          <div className="card-title">⚡ Live Prediction Feed</div>
          <div className="card-subtitle">
            {lastTick ? `Last update: ${lastTick}` : "Waiting for data..."}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 6,
            fontSize: 11, fontWeight: 600,
            color: connected ? "var(--green)" : "var(--red)",
            background: connected ? "var(--green-bg)" : "var(--red-bg)",
            padding: "4px 10px", borderRadius: 20,
            border: `1px solid ${connected ? "rgba(34,197,94,0.2)" : "rgba(239,68,68,0.2)"}`,
          }}>
            <div style={{
              width: 6, height: 6, borderRadius: "50%",
              background: connected ? "var(--green)" : "var(--red)",
              animation: connected ? "pulse-dot 1.5s infinite" : "none",
            }} />
            {connected ? "Connected" : "Reconnecting..."}
          </div>
        </div>
      </div>

      <div ref={feedRef} style={{ maxHeight: 420, overflowY: "auto" }}>
        {feed.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)" }}>
            <div style={{ fontSize: 32, marginBottom: 10 }}>📡</div>
            <div style={{ fontSize: 13 }}>Waiting for real-time predictions...</div>
            <div style={{ fontSize: 11, marginTop: 6, color: "var(--text-muted)" }}>
              Auto-updates every 5 seconds
            </div>
          </div>
        ) : (
          feed.map((r, i) => (
            <div key={`${r.transformer_id}-${r.ts}-${i}`} style={{
              padding: "10px 16px",
              borderBottom: "1px solid var(--border)",
              borderLeft: `3px solid ${STATUS_COLOR[r.status] || "#64748b"}`,
              background: i === 0 ? "rgba(59,130,246,0.04)" : "transparent",
              transition: "background 0.5s",
              animation: i === 0 ? "slide-in 0.3s ease" : "none",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                {/* Status dot */}
                <div style={{
                  width: 7, height: 7, borderRadius: "50%", flexShrink: 0,
                  background: STATUS_COLOR[r.status] || "#64748b",
                  boxShadow: r.status === "critical" ? `0 0 6px ${STATUS_COLOR.critical}` : "none",
                }} />
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-primary)" }}>
                  {r.transformer_name}
                </span>
                <code style={{ fontSize: 10 }}>{r.transformer_ref}</code>
                <span style={{ marginLeft: "auto", fontSize: 10, color: "var(--text-muted)" }}>
                  {formatTime(new Date(r.ts).toISOString())}
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10, paddingLeft: 15 }}>
                {/* Prediction */}
                <span style={{
                  fontSize: 12, fontWeight: 600, textTransform: "capitalize",
                  color: r.is_anomaly ? "var(--red)" : "var(--green)",
                }}>
                  {r.is_anomaly ? "⚠ " : "✓ "}
                  {r.fault_type.replace(/_/g, " ")}
                </span>

                {/* Confidence bar */}
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: "auto" }}>
                  <div style={{
                    width: 60, height: 4, borderRadius: 2,
                    background: "var(--bg-surface)", overflow: "hidden",
                  }}>
                    <div style={{
                      height: "100%", borderRadius: 2,
                      width: `${r.confidence}%`,
                      background: r.confidence > 80
                        ? "var(--green)"
                        : r.confidence > 60
                        ? "var(--amber)"
                        : "var(--red)",
                      transition: "width 0.4s ease",
                    }} />
                  </div>
                  <span style={{
                    fontSize: 11, fontWeight: 700, minWidth: 38,
                    color: r.confidence > 80 ? "var(--green)" : r.confidence > 60 ? "var(--amber)" : "var(--red)",
                  }}>
                    {r.confidence.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
