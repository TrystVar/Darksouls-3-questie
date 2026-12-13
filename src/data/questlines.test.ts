import { describe, expect, test } from "bun:test";

import { questlines } from "./questlines";

describe("questlines", () => {
  test("ids are unique, url-safe slugs", () => {
    const ids = questlines.map((questline) => questline.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  test("every questline has ordered steps with text and a location", () => {
    for (const questline of questlines) {
      expect(questline.steps.length).toBeGreaterThan(0);
      for (const step of questline.steps) {
        expect(step.text.length).toBeGreaterThan(0);
        expect(step.location.length).toBeGreaterThan(0);
      }
    }
  });
});
