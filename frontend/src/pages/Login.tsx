import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuthStore } from "../store/authStore";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPass, setShowPass] = useState(false);
  const login = useAuthStore((s) => s.login);
  const token = useAuthStore((s) => s.token);
  const navigate = useNavigate();

  useEffect(() => { if (token) navigate("/dashboard"); }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { username, password });
      login(res.data.access_token);
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.page}>
      {/* Animated background */}
      <div style={s.bgGrid} />
      <div style={s.bgGlow1} />
      <div style={s.bgGlow2} />

      {/* Back to landing */}
      <button style={s.backBtn} onClick={() => navigate("/")}>
        ← Back to Home
      </button>

      <div style={s.container}>
        {/* Left panel */}
        <div style={s.left}>
          <div style={s.leftInner}>
            <div style={s.brand}>
              <div style={s.brandIcon}></div>
              <div>
                <div style={s.brandName}>TransGuard AI</div>
                <div style={s.brandSub}>Industrial Monitor Platform</div>
              </div>
            </div>

            <h1 style={s.headline}>
              Monitor. Detect.<br />
              <span style={s.headlineAccent}>Prevent.</span>
            </h1>
            <p style={s.desc}>
              AI-powered fault detection and real-time frequency analysis for your transformer fleet.
            </p>

            <div style={s.featureList}>
              {[
                { text: "CNN-Transformer ML fault detection" },
                { text: "Live WebSocket streaming" },
                { text: "Fleet analytics & health scores" },
                { text: "Configurable alert thresholds" },
              ].map((f) => (
                <div key={f.text} style={s.featureItem}>
                  <span style={s.featureText}>{f.text}</span>
                </div>
              ))}
            </div>

            <div style={s.testimonial}>
              <div style={s.testimonialText}>
                "Real-time fault detection that actually works — reduced our unplanned downtime significantly."
              </div>
              <div style={s.testimonialAuthor}>— Power Grid Operations Team</div>
            </div>
          </div>
        </div>

        {/* Right panel - Login form */}
        <div style={s.right}>
          <div style={s.card}>
            <div style={s.cardTop}>
              <div style={s.cardIcon}></div>
              <h2 style={s.cardTitle}>Admin Portal</h2>
              <p style={s.cardSub}>Sign in to access your dashboard</p>
            </div>

            <form onSubmit={handleSubmit} style={s.form}>
              <div style={s.formGroup}>
                <label style={s.label}>Username</label>
                <div style={s.inputWrap}>
                  <input
                    style={s.input}
                    placeholder="Enter username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    autoFocus
                    autoComplete="username"
                  />
                </div>
              </div>

              <div style={s.formGroup}>
                <label style={s.label}>Password</label>
                <div style={s.inputWrap}>
                  <input
                    style={{ ...s.input, paddingRight: 44 }}
                    type={showPass ? "text" : "password"}
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    style={s.eyeBtn}
                    onClick={() => setShowPass(!showPass)}
                    tabIndex={-1}
                  >
                    {showPass ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {error && (
                <div style={s.errorBox}>
                  <span>Error:</span>
                  <span>{error}</span>
                </div>
              )}

              <button
                style={{ ...s.submitBtn, ...(loading ? s.submitBtnLoading : {}) }}
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span style={s.spinner} />
                    Signing in...
                  </>
                ) : (
                  "Sign In →"
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
    background: "#060d1a", position: "relative", overflow: "hidden",
    fontFamily: "'Inter','Segoe UI',system-ui,sans-serif",
  },
  bgGrid: {
    position: "absolute", inset: 0, pointerEvents: "none",
    backgroundImage: "linear-gradient(rgba(59,130,246,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(59,130,246,0.04) 1px,transparent 1px)",
    backgroundSize: "40px 40px",
  },
  bgGlow1: {
    position: "absolute", top: "-20%", left: "-10%",
    width: 600, height: 600, borderRadius: "50%",
    background: "radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)",
    pointerEvents: "none",
  },
  bgGlow2: {
    position: "absolute", bottom: "-20%", right: "-10%",
    width: 500, height: 500, borderRadius: "50%",
    background: "radial-gradient(circle, rgba(124,58,237,0.1) 0%, transparent 70%)",
    pointerEvents: "none",
  },
  backBtn: {
    position: "absolute", top: 20, left: 24, zIndex: 10,
    background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
    color: "#8ba3c0", borderRadius: 8, padding: "7px 14px",
    fontSize: 12, cursor: "pointer", fontFamily: "inherit",
  },
  container: {
    position: "relative", zIndex: 1,
    display: "flex", width: "100%", maxWidth: 1000,
    minHeight: "100vh",
  },
  left: {
    flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
    padding: "80px 60px",
  },
  leftInner: { maxWidth: 420 },
  brand: { display: "flex", alignItems: "center", gap: 12, marginBottom: 40 },
  brandIcon: {
    width: 40, height: 40, borderRadius: 10,
    background: "linear-gradient(135deg,#1d4ed8,#3b82f6)",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 18, boxShadow: "0 0 20px rgba(59,130,246,0.4)",
  },
  brandName: { fontSize: 15, fontWeight: 700, color: "#e2e8f0" },
  brandSub: { fontSize: 11, color: "#4a6580" },
  headline: { fontSize: "clamp(32px,4vw,48px)", fontWeight: 800, color: "#e2e8f0", lineHeight: 1.15, marginBottom: 16 },
  headlineAccent: {
    background: "linear-gradient(135deg,#3b82f6,#a78bfa)",
    WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
  },
  desc: { fontSize: 14, color: "#8ba3c0", lineHeight: 1.7, marginBottom: 32 },
  featureList: { display: "flex", flexDirection: "column", gap: 12, marginBottom: 36 },
  featureItem: { display: "flex", alignItems: "center", gap: 12 },
  featureIcon: { fontSize: 18, width: 28, textAlign: "center" },
  featureText: { fontSize: 13, color: "#8ba3c0" },
  testimonial: {
    background: "rgba(17,34,64,0.6)", border: "1px solid rgba(30,58,95,0.8)",
    borderRadius: 12, padding: "16px 18px",
  },
  testimonialText: { fontSize: 13, color: "#8ba3c0", lineHeight: 1.6, fontStyle: "italic", marginBottom: 8 },
  testimonialAuthor: { fontSize: 11, color: "#4a6580", fontWeight: 600 },
  right: {
    width: 460, display: "flex", alignItems: "center", justifyContent: "center",
    padding: "40px 40px",
    background: "rgba(13,27,46,0.7)", backdropFilter: "blur(20px)",
    borderLeft: "1px solid rgba(30,58,95,0.8)",
  },
  card: { width: "100%", maxWidth: 380 },
  cardTop: { textAlign: "center", marginBottom: 28 },
  cardIcon: {
    width: 56, height: 56, borderRadius: 14,
    background: "linear-gradient(135deg,#1d4ed8,#3b82f6)",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 26, margin: "0 auto 14px",
    boxShadow: "0 0 28px rgba(59,130,246,0.4)",
  },
  cardTitle: { fontSize: 22, fontWeight: 700, color: "#e2e8f0", marginBottom: 6 },
  cardSub: { fontSize: 13, color: "#4a6580" },
  form: { display: "flex", flexDirection: "column", gap: 16 },
  formGroup: { display: "flex", flexDirection: "column", gap: 6 },
  label: { fontSize: 12, fontWeight: 600, color: "#8ba3c0" },
  inputWrap: { position: "relative", display: "flex", alignItems: "center" },
  inputIcon: { position: "absolute", left: 12, fontSize: 14, pointerEvents: "none" },
  input: {
    width: "100%", background: "rgba(13,27,46,0.8)",
    border: "1px solid rgba(30,58,95,0.8)", borderRadius: 9,
    padding: "11px 14px 11px 38px",
    color: "#e2e8f0", fontSize: 14, outline: "none",
    transition: "border-color 0.15s, box-shadow 0.15s",
    fontFamily: "inherit",
  },
  eyeBtn: {
    position: "absolute", right: 10, background: "none", border: "none",
    cursor: "pointer", fontSize: 14, padding: 4, color: "#4a6580",
  },
  errorBox: {
    background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
    borderRadius: 8, padding: "10px 14px", fontSize: 13, color: "#f87171",
    display: "flex", gap: 8, alignItems: "center",
  },
  submitBtn: {
    background: "linear-gradient(135deg,#1d4ed8,#3b82f6)",
    color: "#fff", border: "none", borderRadius: 9,
    padding: "13px", fontSize: 14, fontWeight: 700, cursor: "pointer",
    display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
    boxShadow: "0 0 20px rgba(59,130,246,0.3)",
    transition: "opacity 0.15s, transform 0.15s",
    fontFamily: "inherit",
  },
  submitBtnLoading: { opacity: 0.7, cursor: "not-allowed" },
  spinner: {
    width: 14, height: 14,
    border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff",
    borderRadius: "50%", display: "inline-block",
    animation: "spin 0.6s linear infinite",
  },
  divider: { display: "flex", alignItems: "center", gap: 10, margin: "20px 0 16px" },
  dividerLine: { flex: 1, height: 1, background: "rgba(30,58,95,0.8)" },
  dividerText: { fontSize: 11, color: "#4a6580", whiteSpace: "nowrap" },
  credBox: {
    background: "rgba(13,27,46,0.6)", border: "1px solid rgba(30,58,95,0.8)",
    borderRadius: 8, padding: "12px 14px",
    display: "flex", flexDirection: "column", gap: 8, marginBottom: 12,
  },
  credRow: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  credKey: { fontSize: 12, color: "#4a6580" },
  credVal: {
    background: "rgba(34,211,238,0.1)", padding: "2px 8px",
    borderRadius: 4, fontSize: 12, color: "#22d3ee",
    fontFamily: "'Fira Code','Consolas',monospace",
  },
  quickFill: {
    width: "100%", background: "rgba(59,130,246,0.08)",
    border: "1px solid rgba(59,130,246,0.2)", borderRadius: 8,
    color: "#3b82f6", fontSize: 12, fontWeight: 600,
    padding: "9px", cursor: "pointer", fontFamily: "inherit",
    transition: "background 0.15s",
  },
};
