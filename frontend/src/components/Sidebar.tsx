import { useNavigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useThemeStore } from "../store/themeStore";

interface SidebarProps {
  alertCount?: number;
}

const Icon = ({ d, size = 16 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const ICONS = {
  dashboard: "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10",
  analytics: "M18 20V10 M12 20V4 M6 20v-6",
  alerts: "M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9 M13.73 21a2 2 0 01-3.46 0",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6z M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z",
  reports: "M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8",
  logout: "M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4 M16 17l5-5-5-5 M21 12H9",
  sun: "M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42M12 5a7 7 0 100 14A7 7 0 0012 5z",
  moon: "M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z",
  bolt: "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
};

export default function Sidebar({ alertCount = 0 }: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useAuthStore((s) => s.logout);
  const { dark, toggle } = useThemeStore();
  const role = useAuthStore((s) => s.role);
  const fullName = useAuthStore((s) => s.fullName);

  const nav = (path: string) => navigate(path);
  const active = (path: string) => location.pathname === path;

  const isAdmin = role === "admin";
  const isOperator = role === "operator" || role === "admin";

  const ROLE_COLORS: Record<string, string> = {
    admin: "#3b82f6",
    operator: "#22c55e",
  };
  const roleColor = ROLE_COLORS[role || "operator"] || "#64748b";

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Icon d={ICONS.bolt} size={16} />
        </div>
        <div>
          <div className="sidebar-logo-text">TransGuard AI</div>
          <div className="sidebar-logo-sub">Monitor Platform</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Main</div>

        <button className={`nav-item ${active("/dashboard") ? "active" : ""}`} onClick={() => nav("/dashboard")}>
          <span className="nav-icon"><Icon d={ICONS.dashboard} size={15} /></span>
          Dashboard
        </button>

        <button className={`nav-item ${active("/analytics") ? "active" : ""}`} onClick={() => nav("/analytics")}>
          <span className="nav-icon"><Icon d={ICONS.analytics} size={15} /></span>
          Analytics
        </button>

        {isOperator && (
          <button className={`nav-item ${active("/map") ? "active" : ""}`} onClick={() => nav("/map")}>
            <span className="nav-icon">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>
              </svg>
            </span>
            Map View
          </button>
        )}

        {isOperator && (
          <button className={`nav-item ${active("/alerts") ? "active" : ""}`} onClick={() => nav("/alerts")}>
            <span className="nav-icon"><Icon d={ICONS.alerts} size={15} /></span>
            Alerts
            {alertCount > 0 && <span className="nav-badge">{alertCount > 99 ? "99+" : alertCount}</span>}
          </button>
        )}

        <button className={`nav-item ${active("/reports") ? "active" : ""}`} onClick={() => nav("/reports")}>
          <span className="nav-icon"><Icon d={ICONS.reports} size={15} /></span>
          Reports
        </button>

        {isAdmin && (
          <>
            <div className="nav-section-label" style={{ marginTop: 12 }}>Admin</div>
            <button className={`nav-item ${active("/users") ? "active" : ""}`} onClick={() => nav("/users")}>
              <span className="nav-icon">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/>
                  <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
                </svg>
              </span>
              Users
            </button>
            <button className={`nav-item ${active("/settings") ? "active" : ""}`} onClick={() => nav("/settings")}>
              <span className="nav-icon"><Icon d={ICONS.settings} size={15} /></span>
              Settings
            </button>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-avatar" style={{ background: `linear-gradient(135deg, ${roleColor}, ${roleColor}99)` }}>
            {(fullName || "U")[0].toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="sidebar-username" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {fullName || "User"}
            </div>
            <div className="sidebar-role" style={{ color: roleColor, textTransform: "capitalize" }}>{role}</div>
          </div>
          <button className="logout-btn" title={dark ? "Light mode" : "Dark mode"} onClick={toggle}>
            <Icon d={dark ? ICONS.sun : ICONS.moon} size={14} />
          </button>
          <button className="logout-btn" title="Logout" onClick={() => { logout(); navigate("/login"); }}>
            <Icon d={ICONS.logout} size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
}
