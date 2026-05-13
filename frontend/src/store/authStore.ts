import { create } from "zustand";

type Role = "admin" | "operator";

interface AuthState {
  token: string | null;
  role: Role | null;
  username: string | null;
  fullName: string | null;
  login: (token: string) => void;
  logout: () => void;
}

function parseJwt(token: string): any {
  try {
    return JSON.parse(atob(token.split(".")[1]));
  } catch {
    return {};
  }
}

function loadFromStorage() {
  const token = localStorage.getItem("token");
  if (!token) return { token: null, role: null, username: null, fullName: null };
  const payload = parseJwt(token);
  return {
    token,
    role: (payload.role as Role) || null,
    username: payload.sub || null,
    fullName: payload.name || payload.sub || null,
  };
}

export const useAuthStore = create<AuthState>((set) => ({
  ...loadFromStorage(),
  login: (token) => {
    localStorage.setItem("token", token);
    const payload = parseJwt(token);
    set({
      token,
      role: (payload.role as Role) || null,
      username: payload.sub || null,
      fullName: payload.name || payload.sub || null,
    });
  },
  logout: () => {
    localStorage.removeItem("token");
    set({ token: null, role: null, username: null, fullName: null });
  },
}));
