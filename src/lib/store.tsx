/**
 * App-wide singletons and React bindings for the progress store, the status
 * engine and the theme. One store instance exists for the whole SPA; components
 * subscribe with useSyncExternalStore.
 */
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { ds3 } from "./model";
import {
  createProgressStore,
  type Progress,
  type ProgressStore,
} from "./progress";
import { createStatus, type Status } from "./status";

/** The single progress store (localStorage-backed, debounced writes). */
export const store: ProgressStore = createProgressStore(ds3);

/** The single status engine over the bundled dataset. */
export const status: Status = createStatus(ds3);

/** Subscribe to progress changes. */
export function useProgress(): Progress {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

const StoreContext = createContext<ProgressStore>(store);

export function StoreProvider({ children }: { children: ReactNode }) {
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): ProgressStore {
  return useContext(StoreContext);
}

/* ------------------------------------------------------------------ theme */

export type Theme = "dark" | "light";
const THEME_KEY = "ds3-quest-theme";

function readInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // storage unavailable: fall through to the media query, then the default
  }
  try {
    if (window.matchMedia?.("(prefers-color-scheme: light)").matches) return "light";
  } catch {
    // no window (SSR/tests): dark default
  }
  return "dark";
}

function applyTheme(theme: Theme) {
  try {
    document.documentElement.dataset.theme = theme;
  } catch {
    // no document (tests): nothing to apply
  }
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(readInitialTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const set = (t: Theme) => {
    setTheme(t);
    try {
      localStorage.setItem(THEME_KEY, t);
    } catch {
      // storage unavailable: theme applies for this session only
    }
  };

  return [theme, set];
}

/* -------------------------------------------------------------- utilities */

/** Scroll a step card into view. Ids are set by <StepCard id>. */
export function scrollToStep(stepId: string, smooth = true) {
  try {
    document
      .getElementById(`step-${stepId}`)
      ?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
  } catch {
    // no document: no-op
  }
}

/** True when every chapter has visible uncompleted steps. */
export function useOverallPercent(): number {
  const progress = useProgress();
  return useMemo(() => {
    const p = status.overallProgress(progress);
    return p.total === 0 ? 0 : Math.round((p.done / p.total) * 100);
  }, [progress]);
}
