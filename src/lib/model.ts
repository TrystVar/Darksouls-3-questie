/**
 * Types and build-time indexes for ds3_quests.json — the single source of truth.
 * All rendering reads from these structures; nothing is hand-copied into components.
 */
import data from "../data/ds3_quests.json";

export type StepType =
  | "reach"
  | "talk"
  | "collect"
  | "give"
  | "buy"
  | "use"
  | "kill"
  | "boss"
  | "summon"
  | "reload"
  | "choice"
  | "checkpoint"
  | "reward"
  | "info"
  | "ending";

export type Severity = "fatal" | "missable" | "exclusive" | "warning";

export type Confidence = "medium" | "low";

export interface Meta {
  title: string;
  version: string;
  scope: string;
  how_to_render: string[];
  step_types: string[];
  severities: Record<string, string>;
  sources: string[];
  notes: string[];
}

export interface Chapter {
  id: string;
  order: number;
  name: string;
  kind: "main" | "optional" | "dlc";
  note?: string;
}

export interface Character {
  id: string;
  name: string;
  quests: string[];
}

export interface Quest {
  id: string;
  title: string;
  category: "main" | "npc" | "dlc";
  summary: string;
  characters: string[];
  optional?: boolean;
  first_chapter: string;
  step_ids: string[];
  conflicts: string[];
}

export interface RouteOption {
  id: string;
  label: string;
}

export interface RouteGroup {
  id: string;
  label: string;
  options: RouteOption[];
  decision_step: string;
  exclusive: boolean;
}

export interface Conflict {
  id: string;
  severity: Severity;
  title: string;
  description: string;
  affects: string[];
  resolution: string;
  confidence?: Confidence;
}

export interface Deadline {
  before: string;
  reason: string;
}

export interface BossInfo {
  name: string;
  optional?: boolean;
}

export interface Step {
  id: string;
  order: number;
  chapter: string;
  quest: string;
  character?: string;
  type: StepType | string;
  text: string;
  requires?: string[];
  optional?: boolean;
  route?: string;
  warning?: string;
  confidence?: Confidence;
  conflicts?: string[];
  count?: number;
  deadline?: Deadline;
  boss?: BossInfo;
  reward?: string;
  location?: string;
}

export interface Ending {
  id: string;
  label: string;
  name: string;
  requirements: string;
  steps: string[];
  excludes?: string[];
  conflicts?: string[];
}

export interface Ds3Data {
  meta: Meta;
  chapters: Chapter[];
  characters: Character[];
  quests: Quest[];
  route_groups: RouteGroup[];
  conflicts: Conflict[];
  steps: Step[];
  endings: Ending[];
}

/** The bundled dataset, typed. Imported at build time so the site works offline. */
export const ds3 = data as Ds3Data;

export interface Indexes {
  stepById: Map<string, Step>;
  questById: Map<string, Quest>;
  characterById: Map<string, Character>;
  chapterById: Map<string, Chapter>;
  conflictById: Map<string, Conflict>;
  endingById: Map<string, Ending>;
  routeGroupById: Map<string, RouteGroup>;
  /** All steps sorted by `order` — the global timeline order. */
  stepsSorted: Step[];
  /** chapter id -> its steps sorted by order */
  stepsByChapter: Map<string, Step[]>;
  stepsByQuest: Map<string, Step[]>;
  stepsByCharacter: Map<string, Step[]>;
  /** route option id -> owning route group id */
  routeToGroup: Map<string, string>;
  /** step id -> ids of steps that require it (reverse of `requires`) */
  dependents: Map<string, string[]>;
  /** step id -> steps whose deadline.before is that id */
  deadlineTargets: Map<string, Step[]>;
  /** chapters sorted by order */
  chaptersSorted: Chapter[];
  /** quests sorted by first appearance in the timeline */
  questsSorted: Quest[];
}

function sortedByOrder<T extends { order: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.order - b.order);
}

/** Build all lookup maps once on load. */
export function buildIndexes(d: Ds3Data): Indexes {
  const stepById = new Map(d.steps.map((s) => [s.id, s]));
  const questById = new Map(d.quests.map((q) => [q.id, q]));
  const characterById = new Map(d.characters.map((c) => [c.id, c]));
  const chapterById = new Map(d.chapters.map((c) => [c.id, c]));
  const conflictById = new Map(d.conflicts.map((c) => [c.id, c]));
  const endingById = new Map(d.endings.map((e) => [e.id, e]));
  const routeGroupById = new Map(d.route_groups.map((g) => [g.id, g]));

  const stepsByChapter = new Map<string, Step[]>();
  for (const chapter of d.chapters) stepsByChapter.set(chapter.id, []);
  const stepsByQuest = new Map<string, Step[]>();
  for (const quest of d.quests) stepsByQuest.set(quest.id, []);
  const stepsByCharacter = new Map<string, Step[]>();

  const routeToGroup = new Map<string, string>();
  for (const group of d.route_groups) {
    for (const option of group.options) routeToGroup.set(option.id, group.id);
  }

  const dependents = new Map<string, string[]>();
  const deadlineTargets = new Map<string, Step[]>();

  for (const step of d.steps) {
    (stepsByChapter.get(step.chapter) ?? []).push(step);
    (stepsByQuest.get(step.quest) ?? []).push(step);
    if (step.character) {
      const list = stepsByCharacter.get(step.character) ?? [];
      list.push(step);
      stepsByCharacter.set(step.character, list);
    }
    for (const req of step.requires ?? []) {
      const list = dependents.get(req) ?? [];
      list.push(step.id);
      dependents.set(req, list);
    }
    if (step.deadline) {
      const list = deadlineTargets.get(step.deadline.before) ?? [];
      list.push(step);
      deadlineTargets.set(step.deadline.before, list);
    }
  }

  for (const list of stepsByChapter.values()) list.sort((a, b) => a.order - b.order);
  for (const list of stepsByQuest.values()) list.sort((a, b) => a.order - b.order);
  for (const list of stepsByCharacter.values()) list.sort((a, b) => a.order - b.order);

  const stepsSorted = sortedByOrder(d.steps);
  const chaptersSorted = sortedByOrder(d.chapters);

  const firstOrderByQuest = new Map<string, number>();
  for (const step of stepsSorted) {
    if (!firstOrderByQuest.has(step.quest)) firstOrderByQuest.set(step.quest, step.order);
  }
  const questsSorted = [...d.quests].sort(
    (a, b) => (firstOrderByQuest.get(a.id) ?? Infinity) - (firstOrderByQuest.get(b.id) ?? Infinity),
  );

  return {
    stepById,
    questById,
    characterById,
    chapterById,
    conflictById,
    endingById,
    routeGroupById,
    stepsSorted,
    stepsByChapter,
    stepsByQuest,
    stepsByCharacter,
    routeToGroup,
    dependents,
    deadlineTargets,
    chaptersSorted,
    questsSorted,
  };
}

/** Indexes for the bundled dataset, built once at module load. */
export const idx = buildIndexes(ds3);
