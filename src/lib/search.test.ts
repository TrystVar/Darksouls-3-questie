/**
 * Unit tests for the global search (spec §10): matching over step text,
 * character names, quest titles and boss names.
 */
import { describe, test } from "bun:test";
import assert from "node:assert";

import { searchSteps } from "./search";
import { idx } from "./model";

describe("searchSteps", () => {
  test("ignores queries shorter than two characters", () => {
    assert.equal(searchSteps("y").length, 0);
    assert.equal(searchSteps("  ").length, 0);
  });

  test("matches boss names", () => {
    const hits = searchSteps("gundyr");
    assert.ok(hits.length >= 1);
    assert.ok(hits.some((h) => h.step.id === "boss.iudex_gundyr" && h.kind === "boss"));
  });

  test("matches character names", () => {
    const hits = searchSteps("yoel");
    assert.ok(hits.length >= 1);
    assert.ok(hits.every((h) => h.kind === "character" || h.kind === "step" || h.kind === "quest"));
    assert.ok(hits.some((h) => h.step.character === "yoel" || /yoel/i.test(h.step.text)));
  });

  test("matches quest titles", () => {
    const hits = searchSteps("anri of astora");
    assert.ok(hits.length >= 1);
    assert.ok(hits.some((h) => h.kind === "quest"));
    assert.ok(hits.every((h) => h.step.quest === "anri_horace"));
  });

  test("matches step text case-insensitively", () => {
    const hits = searchSteps("DARK SIGIL");
    assert.ok(hits.length >= 1);
    assert.ok(hits.some((h) => h.kind === "step" || h.kind === "quest" || h.kind === "character"));
  });

  test("results are capped by the limit", () => {
    const hits = searchSteps("e", 1); // "e" alone is too short
    assert.equal(hits.length, 0);
    const many = searchSteps("the", 3);
    assert.ok(many.length <= 3);
  });

  test("every hit step exists in the dataset index", () => {
    for (const h of searchSteps("firelink")) {
      assert.ok(idx.stepById.has(h.step.id));
    }
  });
});
