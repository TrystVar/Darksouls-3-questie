/**
 * Data validator for ds3_quests.json. Runs in `bun run build` (fails the build on
 * any error) and in `bun test` (unit-tested via validateData below).
 *
 * Usage: bun scripts/validate-data.ts [path-to-json]
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Ds3Data } from "../src/lib/model";

export interface ValidationResult {
  errors: string[];
  warnings: string[];
  summary: string[];
}

export function validateData(d: Ds3Data): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const summary: string[] = [];

  const stepIds = new Set(d.steps.map((s) => s.id));
  const orders = new Set(d.steps.map((s) => s.order));
  const chapterIds = new Set(d.chapters.map((c) => c.id));
  const questIds = new Set(d.quests.map((q) => q.id));
  const characterIds = new Set(d.characters.map((c) => c.id));
  const conflictIds = new Set(d.conflicts.map((c) => c.id));
  const routeOptionIds = new Set<string>();
  const routeGroupIds = new Set(d.route_groups.map((g) => g.id));

  for (const g of d.route_groups) for (const o of g.options) routeOptionIds.add(o.id);

  // Uniqueness
  if (stepIds.size !== d.steps.length) errors.push("steps[].id contains duplicates");
  if (orders.size !== d.steps.length) errors.push("steps[].order contains duplicates");

  const stepById = new Map(d.steps.map((s) => [s.id, s]));

  // References
  for (const s of d.steps) {
    if (!chapterIds.has(s.chapter)) errors.push(`step ${s.id}: unknown chapter '${s.chapter}'`);
    if (!questIds.has(s.quest)) errors.push(`step ${s.id}: unknown quest '${s.quest}'`);
    if (s.character && !characterIds.has(s.character))
      errors.push(`step ${s.id}: unknown character '${s.character}'`);
    if (s.route && !routeOptionIds.has(s.route))
      errors.push(`step ${s.id}: route '${s.route}' is not an option of any route group`);
    for (const req of s.requires ?? []) {
      const target = stepById.get(req);
      if (!target) {
        errors.push(`step ${s.id}: requires unknown step '${req}'`);
      } else if (target.order >= s.order) {
        errors.push(
          `step ${s.id}: requires '${req}' whose order (${target.order}) is not lower than its own (${s.order})`,
        );
      }
    }
    if (s.deadline && !stepById.has(s.deadline.before))
      errors.push(`step ${s.id}: deadline.before unknown step '${s.deadline.before}'`);
    for (const c of s.conflicts ?? [])
      if (!conflictIds.has(c)) errors.push(`step ${s.id}: unknown conflict '${c}'`);
    if (!d.meta.step_types.includes(s.type))
      warnings.push(`step ${s.id}: type '${s.type}' is not in meta.step_types`);
  }

  for (const q of d.quests) {
    for (const sid of q.step_ids)
      if (!stepIds.has(sid)) errors.push(`quest ${q.id}: step_ids contains unknown '${sid}'`);
    for (const c of q.conflicts)
      if (!conflictIds.has(c)) errors.push(`quest ${q.id}: unknown conflict '${c}'`);
    for (const ch of q.characters)
      if (!characterIds.has(ch)) errors.push(`quest ${q.id}: unknown character '${ch}'`);
  }

  for (const c of d.characters) {
    for (const qid of c.quests)
      if (!questIds.has(qid)) errors.push(`character ${c.id}: unknown quest '${qid}'`);
  }

  for (const g of d.route_groups) {
    if (!stepIds.has(g.decision_step))
      errors.push(`route group ${g.id}: decision_step '${g.decision_step}' does not exist`);
  }

  for (const e of d.endings) {
    for (const sid of e.steps)
      if (!stepIds.has(sid)) errors.push(`ending ${e.id}: steps contains unknown '${sid}'`);
    for (const r of e.excludes ?? [])
      if (!routeOptionIds.has(r))
        errors.push(`ending ${e.id}: excludes unknown route option '${r}'`);
    for (const c of e.conflicts ?? [])
      if (!conflictIds.has(c)) errors.push(`ending ${e.id}: unknown conflict '${c}'`);
  }

  // Dependency cycles (requires edges always go to lower order, so cycles are
  // impossible if the order rule above holds; still check defensively).
  const dependents = new Map<string, string[]>();
  for (const s of d.steps)
    for (const r of s.requires ?? []) {
      const list = dependents.get(r) ?? [];
      list.push(s.id);
      dependents.set(r, list);
    }
  const WHITE = 0, GRAY = 1, BLACK = 2;
  const color = new Map<string, number>();
  const visit = (id: string): boolean => {
    color.set(id, GRAY);
    for (const dep of dependents.get(id) ?? []) {
      const c = color.get(dep) ?? WHITE;
      if (c === GRAY) return false;
      if (c === WHITE && !visit(dep)) return false;
    }
    color.set(id, BLACK);
    return true;
  };
  for (const s of d.steps) {
    if ((color.get(s.id) ?? WHITE) === WHITE && !visit(s.id)) {
      errors.push(`dependency cycle detected involving step '${s.id}'`);
      break;
    }
  }

  // Summary
  const withConfidence = d.steps.filter((s) => s.confidence).length;
  const withDeadline = d.steps.filter((s) => s.deadline).length;
  const withConflicts = d.steps.filter((s) => s.conflicts?.length).length;
  const withRoutes = d.steps.filter((s) => s.route).length;
  summary.push(`version ${d.meta.version}`);
  summary.push(`${d.steps.length} steps, ${d.quests.length} quests, ${d.chapters.length} chapters`);
  summary.push(
    `${d.conflicts.length} conflicts, ${d.route_groups.length} route groups, ${d.endings.length} endings, ${d.characters.length} characters`,
  );
  summary.push(
    `${withConfidence} steps with confidence flags, ${withDeadline} with deadlines, ${withConflicts} referencing conflicts, ${withRoutes} routed`,
  );

  return { errors, warnings, summary };
}

// Run directly: bun scripts/validate-data.ts [path]
if (import.meta.main) {
  const path =
    process.argv[2] ??
    fileURLToPath(new URL("../src/data/ds3_quests.json", import.meta.url));
  const raw = readFileSync(path, "utf8");
  const data = JSON.parse(raw) as Ds3Data;
  const result = validateData(data);
  for (const line of result.summary) console.log(`  ${line}`);
  for (const w of result.warnings) console.warn(`warning: ${w}`);
  if (result.errors.length > 0) {
    for (const e of result.errors) console.error(`error: ${e}`);
    console.error(`\n${result.errors.length} error(s) — build failed.`);
    process.exit(1);
  }
  console.log("Data validation passed.");
}
