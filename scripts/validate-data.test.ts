/**
 * Unit tests for the data validator (spec §9). These are the tests behind the
 * build guard: `bun run build` and `bun test` both run scripts/validate-data.ts,
 * so a broken data edit has to fail here first.
 *
 * Each test mutates a deep clone of the real dataset, so the assertions exercise
 * the rule under test rather than accidental breakage elsewhere in the file.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, test } from "bun:test";
import assert from "node:assert";

import { validateData } from "./validate-data";
import type { Ds3Data, Step } from "../src/lib/model";

const DATA_PATH = fileURLToPath(new URL("../src/data/ds3_quests.json", import.meta.url));
const realData = JSON.parse(readFileSync(DATA_PATH, "utf8")) as Ds3Data;

/** A dataset you may vandalise without touching the shared fixture. */
function fixture(): Ds3Data {
  return structuredClone(realData);
}

function step(d: Ds3Data, id: string): Step {
  const found = d.steps.find((s) => s.id === id);
  assert.ok(found, `fixture is missing step ${id}`);
  return found;
}

/** Assert some error matches `pattern`, so unrelated errors cannot mask a miss. */
function assertError(d: Ds3Data, pattern: RegExp) {
  const { errors } = validateData(d);
  assert.ok(
    errors.some((e) => pattern.test(e)),
    `expected an error matching ${pattern}, got: ${JSON.stringify(errors)}`,
  );
}

describe("validate-data: the shipped dataset", () => {
  test("the JSON on disk passes with no errors", () => {
    const result = validateData(realData);
    assert.deepStrictEqual(result.errors, []);
  });

  test("summary reports the counts the CLI prints", () => {
    const { summary } = validateData(realData);
    const joined = summary.join("\n");
    assert.match(joined, new RegExp(`${realData.steps.length} steps`));
    assert.match(joined, new RegExp(`${realData.quests.length} quests`));
    assert.match(joined, new RegExp(`${realData.conflicts.length} conflicts`));
    assert.match(joined, /\d+ steps with confidence flags/);
  });
});

describe("validate-data: rule 1 — unique ids and orders", () => {
  test("duplicate step id fails", () => {
    const d = fixture();
    d.steps.push({ ...structuredClone(d.steps[0]!), order: 10_000 });
    assertError(d, /steps\[\]\.id contains duplicates/);
  });

  test("duplicate order fails", () => {
    const d = fixture();
    d.steps.push({ ...structuredClone(d.steps[0]!), id: "dup.order.probe" });
    assertError(d, /steps\[\]\.order contains duplicates/);
  });
});

describe("validate-data: rule 2 — requires must exist and point backwards", () => {
  test("requires an unknown step fails", () => {
    const d = fixture();
    step(d, "reach.firelink_shrine").requires = ["does.not.exist"];
    assertError(d, /requires unknown step 'does\.not\.exist'/);
  });

  test("requires a later step fails — acceptance test 11", () => {
    const d = fixture();
    const early = step(d, "reach.cemetery_of_ash");
    const late = step(d, "boss.iudex_gundyr");
    assert.ok(late.order > early.order, "fixture assumption: Gundyr comes after the cemetery");
    early.requires = [late.id];
    assertError(d, /whose order \(\d+\) is not lower than its own/);
  });

  test("requires itself fails", () => {
    const d = fixture();
    const target = step(d, "reach.firelink_shrine");
    target.requires = [target.id];
    assertError(d, new RegExp(`step ${target.id.replace(/\./g, "\\.")}: requires '${target.id.replace(/\./g, "\\.")}'`));
  });
});

describe("validate-data: rule 3 — deadlines", () => {
  test("deadline.before must name an existing step", () => {
    const d = fixture();
    const missed = step(d, "yoel_yuria.02");
    assert.ok(missed.deadline, "fixture assumption: yoel_yuria.02 has a deadline");
    missed.deadline.before = "boss.nowhere";
    assertError(d, /deadline\.before unknown step 'boss\.nowhere'/);
  });
});

describe("validate-data: rule 4 — chapter, quest, character and conflict references", () => {
  test("unknown chapter fails", () => {
    const d = fixture();
    step(d, "reach.firelink_shrine").chapter = "lost_chapter";
    assertError(d, /unknown chapter 'lost_chapter'/);
  });

  test("unknown quest fails", () => {
    const d = fixture();
    step(d, "reach.firelink_shrine").quest = "lost_quest";
    assertError(d, /unknown quest 'lost_quest'/);
  });

  test("unknown character fails", () => {
    const d = fixture();
    step(d, "reach.firelink_shrine").character = "nobody_of_astora";
    assertError(d, /unknown character 'nobody_of_astora'/);
  });

  test("unknown conflict on a step fails", () => {
    const d = fixture();
    step(d, "reach.firelink_shrine").conflicts = ["not_a_conflict"];
    assertError(d, /unknown conflict 'not_a_conflict'/);
  });

  test("unknown conflict on a quest fails", () => {
    const d = fixture();
    d.quests[0]!.conflicts = ["not_a_conflict"];
    assertError(d, /unknown conflict 'not_a_conflict'/);
  });
});

describe("validate-data: rule 5 — routes", () => {
  test("a route id outside every group fails", () => {
    const d = fixture();
    step(d, "reach.firelink_shrine").route = "anri_route_9";
    assertError(d, /route 'anri_route_9' is not an option of any route group/);
  });

  test("a decision_step that does not exist fails", () => {
    const d = fixture();
    d.route_groups[0]!.decision_step = "choice.gone";
    assertError(d, /decision_step 'choice\.gone' does not exist/);
  });
});

describe("validate-data: rule 6 — quest and ending step lists", () => {
  test("quest.step_ids referencing a missing step fails", () => {
    const d = fixture();
    d.quests[0]!.step_ids.push("ghost.step");
    assertError(d, /step_ids contains unknown 'ghost\.step'/);
  });

  test("ending.steps referencing a missing step fails", () => {
    const d = fixture();
    d.endings[0]!.steps.push("ghost.step");
    assertError(d, /steps contains unknown 'ghost\.step'/);
  });

  test("ending.excludes referencing an unknown route option fails", () => {
    const d = fixture();
    d.endings[0]!.excludes = ["route_to_nowhere"];
    assertError(d, /excludes unknown route option 'route_to_nowhere'/);
  });
});

describe("validate-data: rule 7 — dependency cycles", () => {
  test("a two-step cycle is reported in addition to the order violation", () => {
    const d = fixture();
    const a = step(d, "reach.cemetery_of_ash");
    const b = step(d, "boss.iudex_gundyr");
    a.requires = [b.id];
    b.requires = [a.id];
    assertError(d, /dependency cycle detected/);
    assertError(d, /not lower than its own/);
  });
});

describe("validate-data: rule 8 — unknown step type only warns", () => {
  test("an unknown type does not fail the build", () => {
    const d = fixture();
    step(d, "reach.firelink_shrine").type = "teleport" as Step["type"];
    const { errors, warnings } = validateData(d);
    assert.deepStrictEqual(errors, []);
    assert.ok(
      warnings.some((w) => /type 'teleport' is not in meta\.step_types/.test(w)),
      `expected a warning, got ${JSON.stringify(warnings)}`,
    );
  });
});
