import { useEffect, useState } from "react";
import api from "../api/client";
import Sidebar from "../components/Sidebar";

interface User {
  id: number;
  username: string;
  role: "admin" | "operator" | "viewer";
  full_name: string;
}

const ROLE_COLOR: Record<string, string> = {
  admin: "#3b82f6",
  operator: "#22c55e",
};

const ROLE_DESC: Record<string, string> = {
  admin: "Full access — manage users, settings, simulate readings",
  operator: "Field access — view transformer details, alerts, map",
};

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ username: "", password: "", role: "operator", full_name: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchUsers = () => {
    api.get("/auth/users").then(r => { setUsers(r.data); setLoading(false); }).catch(() => setLoading(false));
  };

  useEffect(() => { fetchUsers(); }, []);

  const addUser = async () => {
    if (!form.username || !form.password) { setError("Username and password required"); return; }
    setSaving(true); setError("");
    try {
      await api.post("/auth/users", form);
      setShowAdd(false);
      setForm({ username: "", password: "", role: "operator", full_name: "" });
      fetchUsers();
    } catch (e: any) {
      setError(e.response?.data?.detail || "Failed to create user");
    } finally { setSaving(false); }
  };

  const deleteUser = async (id: number, username: string) => {
    if (!confirm(`Delete user "${username}"?`)) return;
    await api.delete(`/auth/users/${id}`).catch(() => {});
    fetchUsers();
  };

  const changeRole = async (id: number, role: string) => {
    await api.patch(`/auth/users/${id}`, { role }).catch(() => {});
    fetchUsers();
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <div className="topbar">
          <div>
            <div className="topbar-title">User Management</div>
            <div className="topbar-subtitle">Manage access roles for all platform users</div>
          </div>
          <div className="topbar-right">
            <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Add User</button>
          </div>
        </div>

        <div className="page-content">
          {/* Role legend */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 16, marginBottom: 24 }}>
            {(["admin","operator"] as const).map(r => (
              <div key={r} className="card" style={{ borderTop: `2px solid ${ROLE_COLOR[r]}` }}>
                <div className="card-body">
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <div style={{ width: 10, height: 10, borderRadius: "50%", background: ROLE_COLOR[r] }} />
                    <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)", textTransform: "capitalize" }}>{r}</span>
                    <span style={{ marginLeft: "auto", fontSize: 12, color: ROLE_COLOR[r], fontWeight: 600 }}>
                      {users.filter(u => u.role === r).length} user{users.filter(u => u.role === r).length !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.5 }}>{ROLE_DESC[r]}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Users table */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">All Users</div>
              <div className="card-subtitle">{users.length} total</div>
            </div>
            {loading ? (
              <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)" }}>
                <div className="spinner" style={{ margin: "0 auto", width: 24, height: 24, borderWidth: 3 }} />
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Full Name</th>
                    <th>Username</th>
                    <th>Role</th>
                    <th>Access Level</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u, i) => (
                    <tr key={u.id}>
                      <td style={{ color: "var(--text-muted)" }}>{i + 1}</td>
                      <td style={{ color: "var(--text-primary)", fontWeight: 600 }}>{u.full_name}</td>
                      <td><code>{u.username}</code></td>
                      <td>
                        <span style={{
                          display: "inline-flex", alignItems: "center", gap: 6,
                          background: ROLE_COLOR[u.role] + "18",
                          color: ROLE_COLOR[u.role],
                          border: `1px solid ${ROLE_COLOR[u.role]}33`,
                          borderRadius: 20, padding: "3px 10px",
                          fontSize: 11, fontWeight: 700, textTransform: "capitalize",
                        }}>
                          <div style={{ width: 5, height: 5, borderRadius: "50%", background: ROLE_COLOR[u.role] }} />
                          {u.role}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: "var(--text-muted)" }}>{ROLE_DESC[u.role]}</td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          {u.username !== "admin" && (
                            <>
                              <select
                                className="form-select"
                                value={u.role}
                                onChange={e => changeRole(u.id, e.target.value)}
                                style={{ fontSize: 11, padding: "3px 6px" }}
                              >
                                <option value="admin">Admin</option>
                                <option value="operator">Operator</option>
                              </select>
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => deleteUser(u.id, u.username)}
                              >
                                Delete
                              </button>
                            </>
                          )}
                          {u.username === "admin" && (
                            <span style={{ fontSize: 11, color: "var(--text-muted)" }}>Protected</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Add User Modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">Add New User</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" placeholder="e.g. John Engineer"
                  value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Username</label>
                <input className="form-input" placeholder="e.g. john_op"
                  value={form.username} onChange={e => setForm({...form, username: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input className="form-input" type="password" placeholder="Min 6 characters"
                  value={form.password} onChange={e => setForm({...form, password: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
                  <option value="admin">Admin — Full access</option>
                  <option value="operator">Operator — Field access</option>
                </select>
                <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>{ROLE_DESC[form.role]}</div>
              </div>
              {error && <div style={{ fontSize: 12, color: "var(--red)", background: "var(--red-bg)", padding: "8px 12px", borderRadius: 6 }}>{error}</div>}
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={addUser} disabled={saving}>
                {saving ? <><span className="spinner" /> Creating...</> : "Create User"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
