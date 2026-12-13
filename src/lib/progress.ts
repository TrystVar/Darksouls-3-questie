/**
 * Per-user progress state, persisted in localStorage under ds3-quest-progress-v1.
 *
 * All reads/writes are wrapped in try/catch: if storage is unavailable the state
 * is kept in memory and the store reports `storageAvailable: false` so the UI can
 * show a small notice. Stored ids are never trusted — on load, any id that no
 * longer exists in the JSON is dropped.
 */
import { buildIndexes, type Ds3Data } from "./model";

export const STORAGE_KEY = "ds3-quest-progress-v1";
export const PROGRESS_VERSION = 1;

export interface Settings {
  includeDlc: boolean;
  includeOptional: boolean;
  hideCompleted: boolean;
  showUnverified: boolean;
  autoScroll: boolean;
  /** Home page layout: focus view (one objective at a time) when true, full timeline ("detail") when false. */
  focusMode: boolean;
}

export interface Progress {
  v: number;
  /** step id -> completed */
  done: Record<string, true>;
  /** step id -> current count (for steps with `count`) */
  counters: Record<string, number>;
  /** route group id -> selected option id */
  routes: Record<string, string>;
  settings: Settings;
  /** step ids already shown as available in the Focus view (mockup-d-focus:
   * drives the "N new paths revealed" state; purely cosmetic, safe to lose). */
  known: Record<string, true>;
}

export function defaultSettings(): Settings {
  return {
    includeDlc: false,
    includeOptional: true,
    hideCompleted: false,
    showUnverified: true,
    autoScroll: true,
    focusMode: true,
  };
}

export function defaultProgress(): Progress {
  return {
    v: PROGRESS_VERSION,
    done: {},
    counters: {},
    routes: {},
    settings: defaultSettings(),
    known: {},
  };
}

/** Minimal storage shape so tests can inject an in-memory fake. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** In-memory fallback used when localStorage is unavailable (private mode, tests). */
export function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

export function getDefaultStorage(): StorageLike {
  try {
    if (typeof localStorage !== "undefined") return localStorage;
  } catch {
    // accessing localStorage can throw (e.g. disabled cookies)
  }
  return createMemoryStorage();
}

function asBool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

/**
 * Validate an arbitrary parsed object against the current dataset and return a
 * clean Progress. Unknown step/quest/route ids are dropped; wrong types fall back
 * to defaults. Never throws.
 */
export function sanitizeProgress(raw: unknown, d: Ds3Data): Progress {
  const base = defaultProgress();
  if (!raw || typeof raw !== "object") return base;
  const idx = buildIndexes(d);
  const r = raw as Record<string, unknown>;

  const done: Record<string, true> = {};
  if (r.done && typeof r.done === "object") {
    for (const [k, v] of Object.entries(r.done as Record<string, unknown>)) {
      if (v === true && idx.stepById.has(k)) done[k] = true;
    }
  }

  const counters: Record<string, number> = {};
  if (r.counters && typeof r.counters === "object") {
    for (const [k, v] of Object.entries(r.counters as Record<string, unknown>)) {
      const step = idx.stepById.get(k);
      if (!step || typeof v !== "number" || !Number.isFinite(v)) continue;
      const n = Math.max(0, Math.floor(v));
      counters[k] = step.count != null ? Math.min(n, step.count) : n;
    }
  }

  const routes: Record<string, string> = {};
  if (r.routes && typeof r.routes === "object") {
    for (const [groupId, optionId] of Object.entries(r.routes as Record<string, unknown>)) {
      const group = idx.routeGroupById.get(groupId);
      if (group && typeof optionId === "string" && group.options.some((o) => o.id === optionId)) {
        routes[groupId] = optionId;
      }
    }
  }

  const s = (r.settings ?? {}) as Record<string, unknown>;
  const settings: Settings = {
    includeDlc: asBool(s.includeDlc, base.settings.includeDlc),
    includeOptional: asBool(s.includeOptional, base.settings.includeOptional),
    hideCompleted: asBool(s.hideCompleted, base.settings.hideCompleted),
    showUnverified: asBool(s.showUnverified, base.settings.showUnverified),
    autoScroll: asBool(s.autoScroll, base.settings.autoScroll),
    focusMode: asBool(s.focusMode, base.settings.focusMode),
  };

  const known: Record<string, true> = {};
  if (r.known && typeof r.known === "object") {
    for (const [k, v] of Object.entries(r.known as Record<string, unknown>)) {
      if (v === true && idx.stepById.has(k)) known[k] = true;
    }
  }

  return { v: PROGRESS_VERSION, done, counters, routes, settings, known };
}

/** Read and sanitize progress from storage. Returns defaults on any failure. */
export function loadProgress(d: Ds3Data, storage: StorageLike = getDefaultStorage()): {
  progress: Progress;
  storageAvailable: boolean;
} {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { progress: defaultProgress(), storageAvailable: true };
    return { progress: sanitizeProgress(JSON.parse(raw), d), storageAvailable: true };
  } catch {
    return { progress: defaultProgress(), storageAvailable: false };
  }
}

/** Serialize progress for export (same object shape as stored). */
export function exportProgress(p: Progress): string {
  return JSON.stringify(p, null, 2);
}

/**
 * Parse an imported JSON string into a clean Progress. Throws on invalid JSON or
 * a non-object payload so the UI can show an error instead of applying garbage.
 */
export function parseImportedProgress(json: string, d: Ds3Data): Progress {
  const parsed: unknown = JSON.parse(json);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Imported file is not a progress object.");
  }
  return sanitizeProgress(parsed, d);
}

export interface ProgressStore {
  get(): Progress;
  subscribe(listener: () => void): () => void;
  update(mutator: (p: Progress) => void): void;
  setDone(stepId: string, done: boolean): void;
  setCounter(stepId: string, value: number): void;
  /** Detail timeline: rewrite the step's whole quest chain so `stepId` is the
   * next thing to do — earlier chain steps become done, it and later ones cleared. */
  setStage(stepId: string): void;
  setRoute(groupId: string, optionId: string): void;
  /** Revert a route group to "Not chosen" (mockup-d-settings/mockup-d-endings). */
  clearRoute(groupId: string): void;
  /** Record step ids as seen in the Focus view (no-op for already-known ids). */
  markKnown(stepIds: string[]): void;
  /** Reset ticks, counters and seen-paths; keep routes and settings
   * (mockup-d-settings). */
  resetProgress(): void;
  updateSettings(patch: Partial<Settings>): void;
  reset(): void;
  importJson(json: string): void;
  exportJson(): string;
  storageAvailable: boolean;
  /** Flush any pending debounced write (mainly for tests). */
  flush(): void;
}

/**
 * Reactive progress store. Writes to storage are debounced (~200 ms); state changes
 * notify subscribers immediately.
 */
export function createProgressStore(
  d: Ds3Data,
  storage: StorageLike = getDefaultStorage(),
  debounceMs = 200,
): ProgressStore {
  const idx = buildIndexes(d);
  const loaded = loadProgress(d, storage);
  let state = loaded.progress;
  let storageAvailable = loaded.storageAvailable;
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const persist = () => {
    try {
      storage.setItem(STORAGE_KEY, exportProgress(state));
      storageAvailable = true;
    } catch {
      storageAvailable = false;
    }
  };

  const schedulePersist = () => {
    if (timer) clearTimeout(timer);
    if (debounceMs <= 0) {
      persist();
      return;
    }
    timer = setTimeout(() => {
      timer = undefined;
      persist();
    }, debounceMs);
  };

  const emit = () => {
    for (const l of listeners) l();
  };

  const update: ProgressStore["update"] = (mutator) => {
    // Apply the mutation to a copy so `get()` returns a NEW reference after
    // every change. Components bind with useSyncExternalStore, which only
    // re-renders when the snapshot reference changes — mutating in place
    // would update storage but leave the UI frozen.
    const next: Progress = {
      ...state,
      done: { ...state.done },
      counters: { ...state.counters },
      routes: { ...state.routes },
      settings: { ...state.settings },
      known: { ...state.known },
    };
    mutator(next);
    state = next;
    schedulePersist();
    emit();
  };

  return {
    get: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    update,
    setDone(stepId, done) {
      if (!idx.stepById.has(stepId)) return;
      update((p) => {
        if (done) p.done[stepId] = true;
        else delete p.done[stepId];
      });
    },
    setCounter(stepId, value) {
      const step = idx.stepById.get(stepId);
      if (!step) return;
      const max = step.count ?? Number.MAX_SAFE_INTEGER;
      const n = Math.max(0, Math.min(Math.floor(value), max));
      update((p) => {
        if (n > 0) p.counters[stepId] = n;
        else delete p.counters[stepId];
      });
    },
    setStage(stepId) {
      const step = idx.stepById.get(stepId);
      if (!step) return;
      update((p) => {
        for (const chainStep of idx.stepsByQuest.get(step.quest) ?? []) {
          if (chainStep.order < step.order) {
            p.done[chainStep.id] = true;
            if (chainStep.count != null) p.counters[chainStep.id] = chainStep.count;
          } else {
            delete p.done[chainStep.id];
            delete p.counters[chainStep.id];
          }
        }
      });
    },
    setRoute(groupId, optionId) {
      const group = idx.routeGroupById.get(groupId);
      if (!group || !group.options.some((o) => o.id === optionId)) return;
      update((p) => {
        p.routes[groupId] = optionId;
      });
    },
    clearRoute(groupId) {
      if (!idx.routeGroupById.has(groupId)) return;
      update((p) => {
        delete p.routes[groupId];
      });
    },
    markKnown(stepIds) {
      const fresh = stepIds.filter((id) => idx.stepById.has(id) && !state.known[id]);
      if (fresh.length === 0) return;
      update((p) => {
        for (const id of fresh) p.known[id] = true;
      });
    },
    updateSettings(patch) {
      update((p) => {
        p.settings = { ...p.settings, ...patch };
      });
    },
    resetProgress() {
      // Mockup-d-settings: reset clears ticks, counters and the seen-paths
      // memory, but keeps route choices and settings.
      update((p) => {
        p.done = {};
        p.counters = {};
        p.known = {};
      });
    },
    reset() {
      state = defaultProgress();
      schedulePersist();
      emit();
    },
    importJson(json) {
      state = parseImportedProgress(json, d);
      schedulePersist();
      emit();
    },
    exportJson: () => exportProgress(state),
    get storageAvailable() {
      return storageAvailable;
    },
    flush() {
      if (timer) {
        clearTimeout(timer);
        timer = undefined;
      }
      persist();
    },
  };
}
