import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useEffect, useRef, useState } from "react";

export default function Landing() {
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scrollY, setScrollY] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => { if (token) navigate("/dashboard"); }, [token]);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100);
    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", onScroll);
    return () => { clearTimeout(t); window.removeEventListener("scroll", onScroll); };
  }, []);

  // Neural network particle canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let animId: number;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);

    const nodes: { x: number; y: number; vx: number; vy: number; r: number; pulse: number }[] = [];
    for (let i = 0; i < 80; i++) {
      nodes.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        r: Math.random() * 1.8 + 0.4,
        pulse: Math.random() * Math.PI * 2,
      });
    }

    let frame = 0;
    const draw = () => {
      frame++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      nodes.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.pulse += 0.02;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        const alpha = 0.3 + 0.2 * Math.sin(p.pulse);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(59,130,246,${alpha})`;
        ctx.fill();
      });
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 130) {
            const alpha = 0.12 * (1 - dist / 130);
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.strokeStyle = `rgba(59,130,246,${alpha})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }
      animId = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(animId); window.removeEventListener("resize", resize); };
  }, []);

  const features = [
    {
      num: "01",
      title: "AI Fault Detection",
      desc: "CNN-Transformer neural network classifies winding deformation, insulation degradation, and core faults with 95%+ accuracy.",
    },
    {
      num: "02",
      title: "Live WebSocket Feed",
      desc: "Real-time frequency data streaming with sub-second latency across your entire transformer fleet.",
    },
    {
      num: "03",
      title: "Frequency Analysis",
      desc: "Full-spectrum FRA charts from 10 Hz to 1 MHz per transformer with interactive visualization.",
    },
    {
      num: "04",
      title: "Fleet Analytics",
      desc: "Health scores, severity breakdowns, and historical trend analysis across all monitored units.",
    },
    {
      num: "05",
      title: "Smart Alerting",
      desc: "Configurable thresholds with instant fault notifications and severity classification.",
    },
    {
      num: "06",
      title: "Predictive Maintenance",
      desc: "Flag transformers for inspection before failures occur, reducing unplanned downtime.",
    },
  ];

  const stats = [
    { value: "95.8%", label: "Model Accuracy" },
    { value: "<50ms", label: "Alert Latency" },
    { value: "50+", label: "Transformers" },
    { value: "24/7", label: "Monitoring" },
  ];

  const techStack = ["FastAPI", "PyTorch", "React", "TypeScript", "SQLite", "WebSocket"];

  return (
    <div style={s.page}>
      <canvas ref={canvasRef} style={s.canvas} />

      {/* Gradient orbs */}
      <div style={{ ...s.orb, top: "10%", left: "5%", width: 500, height: 500, background: "radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)" }} />
      <div style={{ ...s.orb, top: "50%", right: "5%", width: 400, height: 400, background: "radial-gradient(circle, rgba(124,58,237,0.07) 0%, transparent 70%)" }} />
      <div style={{ ...s.orb, bottom: "10%", left: "30%", width: 600, height: 300, background: "radial-gradient(circle, rgba(34,211,238,0.05) 0%, transparent 70%)" }} />

      {/* Nav */}
      <nav style={{ ...s.nav, background: scrollY > 20 ? "rgba(6,13,26,0.95)" : "rgba(6,13,26,0.6)" }}>
        <div style={s.navBrand}>
          <div style={s.logoMark}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" fill="#3b82f6" stroke="#3b82f6" strokeWidth="1" strokeLinejoin="round"/>
            </svg>
          </div>
          <span style={s.navName}>TransGuard AI</span>
        </div>
        <div style={s.navLinks}>
          <a href="#features" style={s.navLink}>Features</a>
          <a href="#stats" style={s.navLink}>Platform</a>
          <a href="#tech" style={s.navLink}>Technology</a>
          <button style={s.navBtn} onClick={() => navigate("/login")}>
            Sign In
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ ...s.hero, opacity: visible ? 1 : 0, transform: visible ? "none" : "translateY(20px)", transition: "all 0.8s ease" }}>
        <div style={s.heroBadge}>
          <span style={s.badgeDot} />
          Industrial AI Monitoring Platform
        </div>

        <h1 style={s.heroTitle}>
          Real-Time Transformer
          <br />
          <span style={s.heroGradient}>Health Intelligence</span>
        </h1>

        <p style={s.heroDesc}>
          Monitor your entire transformer fleet with machine learning fault detection,
          live frequency analysis, and predictive maintenance — all in one platform.
        </p>

        <div style={s.heroCtas}>
          <button
            style={s.ctaPrimary}
            onClick={() => navigate("/login")}
            onMouseEnter={e => (e.currentTarget.style.transform = "translateY(-2px)")}
            onMouseLeave={e => (e.currentTarget.style.transform = "none")}
          >
            Launch Dashboard
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </button>
          <a href="#features" style={s.ctaSecondary}>
            View Features
          </a>
        </div>

        {/* Stats */}
        <div id="stats" style={s.statsRow}>
          {stats.map((st, i) => (
            <div key={st.label} style={{ ...s.statItem, borderRight: i < stats.length - 1 ? "1px solid rgba(59,130,246,0.1)" : "none" }}>
              <div style={s.statVal}>{st.value}</div>
              <div style={s.statLbl}>{st.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" style={s.section}>
        <div style={s.sectionInner}>
          <div style={s.sectionTag}>Platform Capabilities</div>
          <h2 style={s.sectionTitle}>
            Everything you need to protect<br />your power infrastructure
          </h2>
          <p style={s.sectionDesc}>
            Built for power engineers and grid operators who need reliable, real-time insight into transformer health.
          </p>

          <div style={s.featuresGrid}>
            {features.map((f, i) => (
              <div
                key={f.title}
                style={s.featureCard}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = "rgba(59,130,246,0.4)";
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.boxShadow = "0 16px 40px rgba(0,0,0,0.3)";
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = "rgba(30,58,95,0.6)";
                  e.currentTarget.style.transform = "none";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <div style={s.featureNum}>{f.num}</div>
                <h3 style={s.featureTitle}>{f.title}</h3>
                <p style={s.featureDesc}>{f.desc}</p>
                <div style={s.featureArrow}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2">
                    <path d="M5 12h14M12 5l7 7-7 7"/>
                  </svg>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ ...s.section, background: "rgba(17,34,64,0.3)" }}>
        <div style={s.sectionInner}>
          <div style={s.sectionTag}>How It Works</div>
          <h2 style={s.sectionTitle}>From raw signal to fault detection<br />in milliseconds</h2>

          <div style={s.pipeline}>
            {[
              { step: "1", label: "FRA Signal", desc: "Frequency sweep 10 Hz – 1 MHz" },
              { step: "2", label: "CNN Layers", desc: "Local spectral feature extraction" },
              { step: "3", label: "Transformer", desc: "Long-range pattern recognition" },
              { step: "4", label: "Classification", desc: "Fault type + confidence score" },
              { step: "5", label: "Alert", desc: "Real-time WebSocket broadcast" },
            ].map((p, i) => (
              <div key={p.step} style={{ display: "flex", alignItems: "center", gap: 0 }}>
                <div style={s.pipelineStep}>
                  <div style={s.pipelineNum}>{p.step}</div>
                  <div style={s.pipelineLabel}>{p.label}</div>
                  <div style={s.pipelineDesc}>{p.desc}</div>
                </div>
                {i < 4 && (
                  <div style={s.pipelineArrow}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(59,130,246,0.4)" strokeWidth="2">
                      <path d="M5 12h14M12 5l7 7-7 7"/>
                    </svg>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech stack */}
      <section id="tech" style={s.section}>
        <div style={s.sectionInner}>
          <div style={s.sectionTag}>Technology</div>
          <h2 style={s.sectionTitle}>Built on modern, production-grade stack</h2>
          <div style={s.techRow}>
            {techStack.map((t) => (
              <div key={t} style={s.techBadge}>{t}</div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={s.ctaSection}>
        <div style={s.ctaInner}>
          <div style={s.ctaGlow} />
          <h2 style={s.ctaTitle}>Ready to monitor your fleet?</h2>
          <p style={s.ctaDesc}>
            Sign in to access the full dashboard with live predictions, analytics, and reports.
          </p>
          <button
            style={s.ctaPrimary}
            onClick={() => navigate("/login")}
            onMouseEnter={e => (e.currentTarget.style.transform = "translateY(-2px)")}
            onMouseLeave={e => (e.currentTarget.style.transform = "none")}
          >
            Get Started
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer style={s.footer}>
        <div style={s.footerLeft}>
          <div style={s.logoMark}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" fill="#3b82f6"/>
            </svg>
          </div>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0" }}>TransGuard AI</span>
        </div>
        <div style={s.footerCenter}>
          TransGuard AI · Industrial Monitor Platform · FastAPI + React + PyTorch
        </div>
        <div style={s.footerRight}>
          <a href="#features" style={s.footerLink}>Features</a>
          <a href="#tech" style={s.footerLink}>Technology</a>
          <button style={{ ...s.footerLink, background: "none", border: "none", cursor: "pointer" }} onClick={() => navigate("/login")}>Sign In</button>
        </div>
      </footer>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh", background: "#060d1a", color: "#e2e8f0",
    fontFamily: "'Inter','Segoe UI',system-ui,sans-serif", overflowX: "hidden",
  },
  canvas: { position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 },
  orb: { position: "fixed", borderRadius: "50%", pointerEvents: "none", zIndex: 0 },

  nav: {
    position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "0 48px", height: 64,
    backdropFilter: "blur(20px)",
    borderBottom: "1px solid rgba(59,130,246,0.08)",
    transition: "background 0.3s",
  },
  navBrand: { display: "flex", alignItems: "center", gap: 10 },
  logoMark: {
    width: 32, height: 32, borderRadius: 8,
    background: "linear-gradient(135deg,#1d4ed8,#3b82f6)",
    display: "flex", alignItems: "center", justifyContent: "center",
    boxShadow: "0 0 16px rgba(59,130,246,0.4)",
  },
  navName: { fontSize: 15, fontWeight: 700, color: "#e2e8f0", letterSpacing: "-0.3px" },
  navLinks: { display: "flex", alignItems: "center", gap: 32 },
  navLink: { fontSize: 13, color: "#8ba3c0", textDecoration: "none", transition: "color 0.15s", fontWeight: 500 },
  navBtn: {
    display: "flex", alignItems: "center", gap: 6,
    background: "linear-gradient(135deg,#1d4ed8,#3b82f6)",
    color: "#fff", border: "none", borderRadius: 8,
    padding: "8px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer",
    boxShadow: "0 0 20px rgba(59,130,246,0.3)",
    transition: "box-shadow 0.2s",
  },

  hero: {
    position: "relative", zIndex: 1,
    display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
    padding: "160px 24px 100px",
  },
  heroBadge: {
    display: "inline-flex", alignItems: "center", gap: 8,
    background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.2)",
    borderRadius: 20, padding: "6px 16px", fontSize: 11, fontWeight: 600,
    color: "#7dd3fc", marginBottom: 32, letterSpacing: "0.5px", textTransform: "uppercase",
  },
  badgeDot: {
    width: 6, height: 6, borderRadius: "50%", background: "#3b82f6",
    boxShadow: "0 0 8px #3b82f6", flexShrink: 0,
    animation: "pulse-dot 1.5s infinite",
  } as React.CSSProperties,
  heroTitle: {
    fontSize: "clamp(40px, 6vw, 72px)", fontWeight: 800,
    lineHeight: 1.08, marginBottom: 24, color: "#e2e8f0",
    letterSpacing: "-1.5px",
  },
  heroGradient: {
    background: "linear-gradient(135deg, #60a5fa, #a78bfa 50%, #22d3ee)",
    WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
    backgroundClip: "text",
  },
  heroDesc: {
    fontSize: "clamp(15px, 2vw, 18px)", color: "#8ba3c0",
    maxWidth: 520, lineHeight: 1.75, marginBottom: 40,
  },
  heroCtas: { display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center", marginBottom: 72 },
  ctaPrimary: {
    display: "inline-flex", alignItems: "center", gap: 8,
    background: "linear-gradient(135deg,#1d4ed8,#3b82f6)",
    color: "#fff", border: "none", borderRadius: 10,
    padding: "14px 28px", fontSize: 15, fontWeight: 700, cursor: "pointer",
    boxShadow: "0 0 32px rgba(59,130,246,0.35)",
    transition: "transform 0.2s, box-shadow 0.2s",
    fontFamily: "inherit",
  },
  ctaSecondary: {
    display: "inline-flex", alignItems: "center",
    background: "rgba(255,255,255,0.04)", color: "#94a3b8",
    border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10,
    padding: "14px 28px", fontSize: 15, fontWeight: 500,
    textDecoration: "none", transition: "border-color 0.2s, color 0.2s",
  },
  statsRow: {
    display: "flex", flexWrap: "wrap", justifyContent: "center",
    background: "rgba(255,255,255,0.02)",
    border: "1px solid rgba(59,130,246,0.12)",
    borderRadius: 16, overflow: "hidden",
  },
  statItem: { padding: "28px 48px", textAlign: "center" },
  statVal: { fontSize: 32, fontWeight: 800, color: "#3b82f6", marginBottom: 6, letterSpacing: "-1px" },
  statLbl: { fontSize: 12, color: "#64748b", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.5px" },

  section: { position: "relative", zIndex: 1, padding: "100px 0" },
  sectionInner: { maxWidth: 1100, margin: "0 auto", padding: "0 48px" },
  sectionTag: {
    fontSize: 11, fontWeight: 700, color: "#3b82f6",
    textTransform: "uppercase", letterSpacing: "2px", marginBottom: 16,
  },
  sectionTitle: {
    fontSize: "clamp(26px, 4vw, 40px)", fontWeight: 800,
    color: "#e2e8f0", marginBottom: 16, lineHeight: 1.2, letterSpacing: "-0.5px",
  },
  sectionDesc: { fontSize: 15, color: "#64748b", maxWidth: 520, lineHeight: 1.7, marginBottom: 56 },

  featuresGrid: {
    display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20,
  },
  featureCard: {
    background: "rgba(17,34,64,0.5)", border: "1px solid rgba(30,58,95,0.6)",
    borderRadius: 16, padding: "28px 24px",
    transition: "border-color 0.2s, transform 0.2s, box-shadow 0.2s",
    position: "relative", overflow: "hidden",
  },
  featureNum: {
    fontSize: 11, fontWeight: 700, color: "#3b82f6",
    letterSpacing: "1px", marginBottom: 14,
  },
  featureTitle: { fontSize: 16, fontWeight: 700, color: "#e2e8f0", marginBottom: 10 },
  featureDesc: { fontSize: 13, color: "#64748b", lineHeight: 1.65 },
  featureArrow: { marginTop: 20 },

  pipeline: {
    display: "flex", alignItems: "flex-start", justifyContent: "center",
    gap: 0, flexWrap: "wrap", marginTop: 48,
  },
  pipelineStep: {
    display: "flex", flexDirection: "column", alignItems: "center",
    textAlign: "center", width: 140, padding: "0 8px",
  },
  pipelineNum: {
    width: 44, height: 44, borderRadius: "50%",
    background: "linear-gradient(135deg,#1d4ed8,#3b82f6)",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 16, fontWeight: 800, color: "#fff",
    marginBottom: 12, boxShadow: "0 0 20px rgba(59,130,246,0.3)",
  },
  pipelineLabel: { fontSize: 13, fontWeight: 700, color: "#e2e8f0", marginBottom: 6 },
  pipelineDesc: { fontSize: 11, color: "#64748b", lineHeight: 1.5 },
  pipelineArrow: { paddingTop: 14, flexShrink: 0 },

  techRow: { display: "flex", flexWrap: "wrap", gap: 12, marginTop: 40 },
  techBadge: {
    background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.2)",
    borderRadius: 8, padding: "10px 20px",
    fontSize: 13, fontWeight: 600, color: "#7dd3fc",
    letterSpacing: "0.3px",
  },

  ctaSection: {
    position: "relative", zIndex: 1,
    padding: "100px 48px", textAlign: "center",
  },
  ctaInner: { maxWidth: 600, margin: "0 auto", position: "relative" },
  ctaGlow: {
    position: "absolute", top: "50%", left: "50%",
    transform: "translate(-50%,-50%)",
    width: 500, height: 300, borderRadius: "50%",
    background: "radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)",
    pointerEvents: "none",
  },
  ctaTitle: {
    fontSize: "clamp(28px, 4vw, 44px)", fontWeight: 800,
    color: "#e2e8f0", marginBottom: 16, letterSpacing: "-0.5px",
  },
  ctaDesc: { fontSize: 16, color: "#64748b", marginBottom: 36, lineHeight: 1.7 },

  footer: {
    position: "relative", zIndex: 1,
    borderTop: "1px solid rgba(30,58,95,0.4)",
    padding: "28px 48px",
    display: "flex", alignItems: "center", justifyContent: "space-between",
    flexWrap: "wrap", gap: 16,
  },
  footerLeft: { display: "flex", alignItems: "center", gap: 8 },
  footerCenter: { fontSize: 12, color: "#334155" },
  footerRight: { display: "flex", gap: 20, alignItems: "center" },
  footerLink: { fontSize: 12, color: "#475569", textDecoration: "none", fontFamily: "inherit" },
};
