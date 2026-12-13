/**
 * Pure status logic: visibility, routes, blocked steps, availability, deadlines,
 * objectives and progress aggregations. No React, no storage — everything takes
 * (data, progress) and is unit-tested.
 */
import {
  buildIndexes,
  type Ds3Data,
  type Ending,
  type Indexes,
  type Step,
} from "./model";
import type { Progress } from "./progress";

/**
 * Route groups with an implicit default (spec §6). Groups not listed here (e.g.
 * anri_routes, ending_choice) start unset: their routed steps are hidden until
 * the user picks a route.
 */
export const DEFAULT_ROUTES: Record<string, string> = {
  irina_routes: "irina_holy",
  heysel_vs_sirris: "sirris",
};

export type DeadlineStatus = "done" | "ok" | "at-risk" | "missed";

export interface BlockedInfo {
  blocked: boolean;
  /** required steps that can never be completed because their route is not selected */
  missing: Step[];
}

export interface ProgressCounts {
  done: number;
  total: number;
  optionalDone: number;
  optionalTotal: number;
}

export interface EndingStatus {
  /** false when a route in ending.excludes is currently selected */
  available: boolean;
  /** the selected route option id that excludes this ending, if any */
  excludedBy?: string;
  /** live checklist: ending steps + transitive requires, restricted to visible steps */
  checklist: Step[];
}

export function createStatus(d: Ds3Data) {
  const idx: Indexes = buildIndexes(d);

  /** The selected option for a route group: user choice, else the group default, else unset. */
  function effectiveRoute(groupId: string, progress: Progress): string | undefined {
    return progress.routes[groupId] ?? DEFAULT_ROUTES[groupId];
  }

  /** Route group a step belongs to, if any. */
  function routeGroupOf(step: Step): string | undefined {
    return step.route ? idx.routeToGroup.get(step.route) : undefined;
  }

  /** §6: a step is route-visible if it has no route, or its route is the group's selection. */
  function isRouteVisible(step: Step, progress: Progress): boolean {
    if (!step.route) return true;
    const group = idx.routeToGroup.get(step.route);
    if (!group) return true; // unknown route: validator flags it; render anyway
    return effectiveRoute(group, progress) === step.route;
  }

  /** Settings filters (§10): DLC chapters and optional steps can be turned off. */
  function isFilterVisible(step: Step, progress: Progress): boolean {
    const chapter = idx.chapterById.get(step.chapter);
    if (chapter?.kind === "dlc" && !progress.settings.includeDlc) return false;
    if (step.optional && !progress.settings.includeOptional) return false;
    return true;
  }

  /** §7: full visibility = route + filters + hide-completed. */
  function isVisible(step: Step, progress: Progress): boolean {
    if (!isRouteVisible(step, progress)) return false;
    if (!isFilterVisible(step, progress)) return false;
    if (progress.settings.hideCompleted && isDone(step, progress)) return false;
    return true;
  }

  /** §7: done = checked, or counter reached `count`. */
  function isDone(step: Step, progress: Progress): boolean {
    if (progress.done[step.id]) return true;
    if (step.count != null) return (progress.counters[step.id] ?? 0) >= step.count;
    return false;
  }

  /**
   * §6 blocked steps: a visible step that requires a step hidden because its route
   * is not selected can never be completed.
   */
  function blockedInfo(step: Step, progress: Progress): BlockedInfo {
    const missing: Step[] = [];
    for (const reqId of step.requires ?? []) {
      const req = idx.stepById.get(reqId);
      if (req && !isRouteVisible(req, progress)) missing.push(req);
    }
    return { blocked: missing.length > 0, missing };
  }

  function isBlocked(step: Step, progress: Progress): boolean {
    return blockedInfo(step, progress).blocked;
  }

  /** §7: visible, not done, not blocked, and every requirement is done. */
  function isAvailable(step: Step, progress: Progress): boolean {
    if (!isVisible(step, progress)) return false;
    if (isDone(step, progress)) return false;
    if (isBlocked(step, progress)) return false;
    return (step.requires ?? []).every((reqId) => {
      const req = idx.stepById.get(reqId);
      return req ? isDone(req, progress) : false;
    });
  }

  /**
   * §7 deadlines. A step with `deadline` is at-risk while incomplete and the
   * `before` step is incomplete; missed once the `before` step is complete.
   */
  function deadlineStatus(step: Step, progress: Progress): DeadlineStatus {
    if (!step.deadline) return "ok";
    if (isDone(step, progress)) return "done";
    const before = idx.stepById.get(step.deadline.before);
    if (before && isDone(before, progress)) return "missed";
    return "at-risk";
  }

  function hasWarningConflict(step: Step): boolean {
    return (step.conflicts ?? []).some((cid) => {
      const c = idx.conflictById.get(cid);
      return c?.severity === "fatal" || c?.severity === "exclusive";
    });
  }

  /** §7 current objectives: available steps sorted by order, at-risk/conflicted pinned first. */
  function objectives(progress: Progress): Step[] {
    const available = idx.stepsSorted.filter((s) => isAvailable(s, progress));
    const pinned = available.filter((s) => {
      const st = deadlineStatus(s, progress);
      return st === "at-risk" || st === "missed" || hasWarningConflict(s);
    });
    const rest = available.filter((s) => !pinned.includes(s));
    return [...pinned, ...rest];
  }

  /** §7 "Missable now": every visible at-risk or missed deadline step, sorted by order. */
  function missableNow(progress: Progress): Step[] {
    return idx.stepsSorted.filter((s) => {
      if (!isRouteVisible(s, progress) || !isFilterVisible(s, progress)) return false;
      const st = deadlineStatus(s, progress);
      return st === "at-risk" || st === "missed";
    });
  }

  /** §8 "Warnings": every visible step with a fatal or exclusive conflict, sorted by order. */
  function warnings(progress: Progress): Step[] {
    return idx.stepsSorted.filter(
      (s) =>
        (isRouteVisible(s, progress) && isFilterVisible(s, progress)) &&
        hasWarningConflict(s),
    );
  }

  /** Steps the user would lock out by ticking `stepId` now: incomplete deadline steps targeting it. */
  function deadlineConflictsFor(stepId: string, progress: Progress): Step[] {
    const targets = idx.deadlineTargets.get(stepId) ?? [];
    return targets.filter((s) => !isDone(s, progress));
  }

  /** §6: done steps on the currently selected option of a group (for switch confirmation). */
  function completedOnRoute(groupId: string, optionId: string, progress: Progress): Step[] {
    return idx.stepsSorted.filter((s) => s.route === optionId && isDone(s, progress));
  }

  /** Switching group to newOption needs confirmation if any step on the current option is done. */
  function routeSwitchConflicts(groupId: string, newOption: string, progress: Progress): Step[] {
    const current = effectiveRoute(groupId, progress);
    if (!current || current === newOption) return [];
    return completedOnRoute(groupId, current, progress);
  }

  function countProgress(steps: Step[], progress: Progress): ProgressCounts {
    let done = 0, total = 0, optionalDone = 0, optionalTotal = 0;
    for (const s of steps) {
      if (!isRouteVisible(s, progress) || !isFilterVisible(s, progress)) continue;
      const d = isDone(s, progress);
      if (s.optional) {
        optionalTotal++;
        if (d) optionalDone++;
      } else {
        total++;
        if (d) done++;
      }
    }
    return { done, total, optionalDone, optionalTotal };
  }

  /** §7 chapter progress over visible non-optional steps (optional counted separately). */
  function chapterProgress(chapterId: string, progress: Progress): ProgressCounts {
    return countProgress(idx.stepsByChapter.get(chapterId) ?? [], progress);
  }

  /** §7 quest progress over quest.step_ids. */
  function questProgress(questId: string, progress: Progress): ProgressCounts {
    const quest = idx.questById.get(questId);
    const steps = (quest?.step_ids ?? []).map((id) => idx.stepById.get(id)).filter((s): s is Step => !!s);
    return countProgress(steps, progress);
  }

  /** Whole-game progress over all visible non-optional steps. */
  function overallProgress(progress: Progress): ProgressCounts {
    return countProgress(idx.stepsSorted, progress);
  }

  /**
   * First incomplete route/filter-visible chapter — the "You are here" marker.
   * Info steps have no checkbox and can never be completed, so they must not
   * pin the marker on a chapter the player has finished.
   */
  function currentChapterId(progress: Progress): string | undefined {
    for (const chapter of idx.chaptersSorted) {
      const steps = (idx.stepsByChapter.get(chapter.id) ?? []).filter(
        (s) =>
          isRouteVisible(s, progress) && isFilterVisible(s, progress) &&
          !s.optional && s.type !== "info",
      );
      if (steps.some((s) => !isDone(s, progress))) return chapter.id;
    }
    return undefined;
  }

  /** Transitive closure of `requires`, restricted to route/filter-visible steps, sorted by order. */
  function transitiveRequires(step: Step, progress: Progress): Step[] {
    const seen = new Set<string>();
    const out: Step[] = [];
    const walk = (s: Step) => {
      for (const reqId of s.requires ?? []) {
        if (seen.has(reqId)) continue;
        seen.add(reqId);
        const req = idx.stepById.get(reqId);
        if (!req) continue;
        if (isRouteVisible(req, progress) && isFilterVisible(req, progress)) out.push(req);
        walk(req);
      }
    };
    walk(step);
    return out.sort((a, b) => a.order - b.order);
  }

  /** §8 endings: live checklist + route exclusions. */
  function endingStatus(ending: Ending, progress: Progress): EndingStatus {
    const excludedBy = (ending.excludes ?? []).find((routeOption) => {
      const group = idx.routeToGroup.get(routeOption);
      return group ? effectiveRoute(group, progress) === routeOption : false;
    });
    const checklistSteps = new Map<string, Step>();
    for (const sid of ending.steps) {
      const s = idx.stepById.get(sid);
      if (!s) continue;
      if (isRouteVisible(s, progress) && isFilterVisible(s, progress)) checklistSteps.set(s.id, s);
      for (const r of transitiveRequires(s, progress)) checklistSteps.set(r.id, r);
    }
    const checklist = [...checklistSteps.values()].sort((a, b) => a.order - b.order);
    return { available: !excludedBy, excludedBy, checklist };
  }

  return {
    idx,
    effectiveRoute,
    routeGroupOf,
    isRouteVisible,
    isFilterVisible,
    isVisible,
    isDone,
    blockedInfo,
    isBlocked,
    isAvailable,
    deadlineStatus,
    hasWarningConflict,
    objectives,
    missableNow,
    warnings,
    deadlineConflictsFor,
    completedOnRoute,
    routeSwitchConflicts,
    chapterProgress,
    questProgress,
    overallProgress,
    currentChapterId,
    transitiveRequires,
    endingStatus,
  };
}

export type Status = ReturnType<typeof createStatus>;
