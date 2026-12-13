import { describe, expect, test } from "bun:test";
import { ds3 } from "./model";
import {
  createMemoryStorage,
  createProgressStore,
  defaultProgress,
  exportProgress,
  loadProgress,
  parseImportedProgress,
  sanitizeProgress,
  STORAGE_KEY,
  type Progress,
} from "./progress";

describe("sanitizeProgress", () => {
  test("drops ids that no longer exist in the JSON", () => {
    const dirty = {
      v: 1,
      done: { "reach.cemetery_of_ash": true, "bogus.step": true },
      counters: { "yoel_yuria.02": 99, "bogus.step": 3 },
      routes: { anri_routes: "anri_route_1", bogus_group: "x", heysel_vs_sirris: "not_an_option" },
      settings: { includeDlc: true, hideCompleted: "yes" },
    };
    const p = sanitizeProgress(dirty, ds3);
    expect(Object.keys(p.done)).toEqual(["reach.cemetery_of_ash"]);
    // counter clamped to the step's count (5)
    expect(p.counters["yoel_yuria.02"]).toBe(5);
    expect(p.counters["bogus.step"]).toBeUndefined();
    expect(p.routes).toEqual({ anri_routes: "anri_route_1" });
    expect(p.settings.includeDlc).toBe(true);
    expect(p.settings.hideCompleted).toBe(false); // wrong type -> default
  });

  test("garbage input returns defaults, never throws", () => {
    for (const bad of [null, 42, "str", [], { done: "x" }]) {
      const p = sanitizeProgress(bad, ds3);
      expect(p.v).toBe(1);
      expect(p.settings.includeOptional).toBe(true);
    }
  });
});

describe("load / storage", () => {
  test("corrupted JSON in storage falls back to defaults and reports unavailable", () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, "{not json");
    const { progress, storageAvailable } = loadProgress(ds3, storage);
    expect(progress.done).toEqual({});
    expect(storageAvailable).toBe(false);
  });

  test("round-trip: export -> import is the exact same progress (acceptance 10)", () => {
    const p: Progress = defaultProgress();
    p.done["boss.iudex_gundyr"] = true;
    p.counters["yoel_yuria.02"] = 3;
    p.routes["anri_routes"] = "anri_route_1";
    p.settings.includeDlc = true;
    const json = exportProgress(p);
    const back = parseImportedProgress(json, ds3);
    expect(back).toEqual(p);
  });

  test("import rejects non-object JSON", () => {
    expect(() => parseImportedProgress("[1,2]", ds3)).toThrow();
    expect(() => parseImportedProgress("42", ds3)).toThrow();
  });
});

describe("createProgressStore", () => {
  test("persists to storage (debounced) and notifies subscribers", async () => {
    const storage = createMemoryStorage();
    const store = createProgressStore(ds3, storage, 10);
    let notified = 0;
    store.subscribe(() => notified++);
    store.setDone("reach.cemetery_of_ash", true);
    expect(store.get().done["reach.cemetery_of_ash"]).toBe(true);
    expect(notified).toBe(1);
    store.flush();
    const raw = storage.getItem(STORAGE_KEY);
    expect(raw).toContain("reach.cemetery_of_ash");
    expect(store.storageAvailable).toBe(true);
  });

  test("reload from storage restores state; unknown ids dropped on data update", () => {
    const storage = createMemoryStorage();
    const s1 = createProgressStore(ds3, storage, 0);
    s1.setDone("reach.cemetery_of_ash", true);
    s1.setRoute("anri_routes", "anri_route_2");
    s1.updateSettings({ includeDlc: true });
    const s2 = createProgressStore(ds3, storage, 0);
    expect(s2.get().done["reach.cemetery_of_ash"]).toBe(true);
    expect(s2.get().routes["anri_routes"]).toBe("anri_route_2");
    expect(s2.get().settings.includeDlc).toBe(true);
  });

  test("counter clamps to step count; resetProgress keeps routes and settings", () => {
    const store = createProgressStore(ds3, createMemoryStorage(), 0);
    store.setCounter("yoel_yuria.02", 99);
    expect(store.get().counters["yoel_yuria.02"]).toBe(5);
    store.setDone("reach.cemetery_of_ash", true);
    store.setRoute("anri_routes", "anri_route_2");
    store.updateSettings({ includeDlc: true });
    store.markKnown(["reach.cemetery_of_ash"]);
    store.resetProgress();
    expect(store.get().done).toEqual({});
    expect(store.get().counters).toEqual({});
    expect(store.get().known).toEqual({});
    expect(store.get().routes["anri_routes"]).toBe("anri_route_2");
    expect(store.get().settings.includeDlc).toBe(true);
    store.reset();
    expect(store.get()).toEqual(defaultProgress());
  });

  test("setStage marks the chain's earlier steps done and clears it and everything after", () => {
    const store = createProgressStore(ds3, createMemoryStorage(), 0);
    // yoel_yuria chain in order: .01 talk, .02 use ×5, .03 reload, .04 buy
    store.setDone("yoel_yuria.01", true);
    store.setCounter("yoel_yuria.02", 2);
    store.setDone("yoel_yuria.04", true);
    store.setDone("boss.iudex_gundyr", true); // outside the chain
    store.setRoute("anri_routes", "anri_route_1");
    store.setStage("yoel_yuria.03");
    const p = store.get();
    expect(p.done["yoel_yuria.01"]).toBe(true);
    expect(p.counters["yoel_yuria.02"]).toBe(5); // counter filled to its target
    expect(p.done["yoel_yuria.03"]).toBeUndefined(); // the chosen step is next, not done
    expect(p.done["yoel_yuria.04"]).toBeUndefined(); // later steps cleared
    expect(p.done["boss.iudex_gundyr"]).toBe(true); // other chains untouched
    expect(p.routes["anri_routes"]).toBe("anri_route_1"); // route choices kept
    store.setStage("bogus.step"); // unknown ids are a no-op, never a throw
    expect(store.get().done["yoel_yuria.01"]).toBe(true);
  });

  test("every update returns a new snapshot reference (useSyncExternalStore contract)", () => {
    const store = createProgressStore(ds3, createMemoryStorage(), 0);
    let notified = 0;
    store.subscribe(() => notified++);
    const before = store.get();
    // Each mutating action must replace the snapshot: React's
    // useSyncExternalStore skips re-renders when get() returns the same
    // reference, which froze every button in the UI.
    store.setDone("reach.cemetery_of_ash", true);
    const afterDone = store.get();
    expect(afterDone).not.toBe(before);
    expect(afterDone.done).not.toBe(before.done);
    store.setCounter("yoel_yuria.02", 3);
    const afterCounter = store.get();
    expect(afterCounter).not.toBe(afterDone);
    expect(afterCounter.counters).not.toBe(afterDone.counters);
    store.setRoute("anri_routes", "anri_route_1");
    expect(store.get()).not.toBe(afterCounter);
    store.clearRoute("anri_routes");
    expect(store.get()).not.toBe(afterCounter);
    store.updateSettings({ includeDlc: true });
    expect(store.get()).not.toBe(afterCounter);
    store.markKnown(["reach.cemetery_of_ash"]);
    expect(store.get()).not.toBe(afterCounter);
    store.resetProgress();
    expect(store.get()).not.toBe(afterCounter);
    // Every mutating action notifies subscribers exactly once.
    expect(notified).toBe(7);
  });

  test("clearRoute reverts a group to not chosen; markKnown records only new ids", () => {
    const store = createProgressStore(ds3, createMemoryStorage(), 0);
    store.setRoute("anri_routes", "anri_route_1");
    store.clearRoute("anri_routes");
    expect(store.get().routes["anri_routes"]).toBeUndefined();
    store.markKnown(["reach.cemetery_of_ash"]);
    store.markKnown(["reach.cemetery_of_ash"]);
    expect(Object.keys(store.get().known)).toEqual(["reach.cemetery_of_ash"]);
  });

  test("importJson applies a valid file and throws on garbage", () => {
    const store = createProgressStore(ds3, createMemoryStorage(), 0);
    const p = defaultProgress();
    p.done["boss.abyss_watchers"] = true;
    store.importJson(exportProgress(p));
    expect(store.get().done["boss.abyss_watchers"]).toBe(true);
    expect(() => store.importJson("nope{")).toThrow();
  });
});
