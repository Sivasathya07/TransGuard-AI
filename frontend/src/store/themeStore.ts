import { create } from "zustand";

interface ThemeState {
  dark: boolean;
  toggle: () => void;
  setDark: (v: boolean) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  dark: localStorage.getItem("theme") !== "light",
  toggle: () =>
    set((s) => {
      const next = !s.dark;
      localStorage.setItem("theme", next ? "dark" : "light");
      applyTheme(next);
      return { dark: next };
    }),
  setDark: (v) => {
    localStorage.setItem("theme", v ? "dark" : "light");
    applyTheme(v);
    set({ dark: v });
  },
}));

export function applyTheme(dark: boolean) {
  const root = document.documentElement;
  if (dark) {
    root.style.setProperty("--bg-base",      "#060d1a");
    root.style.setProperty("--bg-surface",   "#0d1b2e");
    root.style.setProperty("--bg-card",      "#112240");
    root.style.setProperty("--bg-hover",     "#1a2f4a");
    root.style.setProperty("--border",       "#1e3a5f");
    root.style.setProperty("--border-light", "#243b55");
    root.style.setProperty("--text-primary", "#e2e8f0");
    root.style.setProperty("--text-secondary","#8ba3c0");
    root.style.setProperty("--text-muted",   "#4a6580");
    root.style.setProperty("--accent-glow",  "rgba(59,130,246,0.15)");
  } else {
    root.style.setProperty("--bg-base",      "#f0f4f8");
    root.style.setProperty("--bg-surface",   "#ffffff");
    root.style.setProperty("--bg-card",      "#ffffff");
    root.style.setProperty("--bg-hover",     "#e8f0fe");
    root.style.setProperty("--border",       "#d1dce8");
    root.style.setProperty("--border-light", "#b8cce0");
    root.style.setProperty("--text-primary", "#0f172a");
    root.style.setProperty("--text-secondary","#334155");
    root.style.setProperty("--text-muted",   "#64748b");
    root.style.setProperty("--accent-glow",  "rgba(59,130,246,0.1)");
  }
}
