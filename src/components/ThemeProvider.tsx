"use client";

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

export type Theme = "dark" | "light";

const THEME_STORAGE_KEY = "unfuzz-theme";
const THEME_EVENT = "unfuzz-theme-change";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (next: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  setTheme: () => {},
  toggleTheme: () => {},
});

function readClientTheme(): Theme {
  if (typeof document === "undefined") {
    return "dark";
  }
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function readServerTheme(): Theme {
  return "dark";
}

function subscribeTheme(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) {
      const next: Theme = event.newValue === "light" ? "light" : "dark";
      applyTheme(next, { persist: false });
    }
  };

  window.addEventListener(THEME_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(THEME_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}

function readAppliedTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function commitTheme(next: Theme, persist: boolean) {
  document.documentElement.dataset.theme = next;
  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors in private/restricted browser modes
    }
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

function applyTheme(next: Theme, options?: { persist?: boolean }) {
  if (typeof document === "undefined") {
    return;
  }

  const persist = options?.persist ?? true;
  const root = document.documentElement;
  const unchanged = readAppliedTheme() === next;
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const startViewTransition = document.startViewTransition?.bind(document);

  const commit = () => {
    flushSync(() => {
      commitTheme(next, persist);
    });
  };

  if (unchanged || reduceMotion || typeof startViewTransition !== "function") {
    if (!unchanged && !reduceMotion) {
      root.classList.add("theme-shifting");
      window.setTimeout(() => {
        root.classList.remove("theme-shifting");
      }, 500);
    }
    commit();
    return;
  }

  root.classList.add("theme-crossfade");
  const transition = startViewTransition(commit);
  void transition.finished.finally(() => {
    root.classList.remove("theme-crossfade");
  });
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    readClientTheme,
    readServerTheme,
  );

  const setTheme = useCallback((next: Theme) => {
    applyTheme(next);
  }, []);

  const toggleTheme = useCallback(() => {
    const current = readClientTheme();
    applyTheme(current === "dark" ? "light" : "dark");
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
