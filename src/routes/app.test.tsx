/**
 * Whole-app SSR smoke tests: render the real route tree through the real router
 * (memory history) and assert each page renders from the real dataset. This is
 * the Checkpoint D verification: the timeline renders every chapter, and all
 * five pages work. routeTree.gen.ts is generated (gitignored); tests skip if
 * it has not been generated yet.
 */
import { renderToString } from "react-dom/server";
import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, test } from "bun:test";
import assert from "node:assert";

import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";

import { NotFound } from "../not-found";
import { ds3 } from "../lib/model";
import { store } from "../lib/store";

const genPath = join(import.meta.dir, "../routeTree.gen.ts");

async function renderApp(path: string): Promise<string> {
  const { routeTree } = await import("../routeTree.gen");
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    defaultNotFoundComponent: NotFound,
  });
  await router.load();
  return renderToString(<RouterProvider router={router} />);
}

/** Strip React SSR comment markers between adjacent text nodes, unescape quotes. */
function text(html: string): string {
  return html.replace(/<!--.*?-->/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
}

/** Sections only render for chapters with visible steps; headings likewise. */
function countChapterSections(html: string): number {
  return new Set((html.match(/id="chapter-([a-z_]+)"/g) ?? []).map((m) => m.replace(/-heading"?$/, "")))
    .size;
}

describe.skipIf(!existsSync(genPath))("app routes (SSR through the real router)", () => {
  test("timeline defaults to the focus view: one area, hero objective, Also Open rail", async () => {
    store.reset();
    const html = text(await renderApp("/"));
    assert.ok(html.includes("Area 1 of"));
    assert.ok(html.includes("Cemetery of Ash"));
    assert.ok(html.includes("Begin in the Cemetery of Ash."));
    assert.ok(html.includes("Also Open"));
    // The detail view's Do-now panel is not part of the focus layout, and the
    // focus view shows only the Missable strip (no Warnings).
    assert.ok(!html.includes("Do now"));
    assert.ok(html.includes("Missable now"));
    assert.ok(!html.includes('aria-label="Warnings"'));
    assert.ok(html.includes("Search steps, characters, bosses"));
    assert.ok(html.includes("Sources and unverified details"));
    assert.ok(html.includes(`data v${ds3.meta.version}`));
    store.reset();
  });

  test("timeline detail view renders the chapters, Do-now panel and strips", async () => {
    store.reset();
    store.updateSettings({ focusMode: false });
    const html = text(await renderApp("/"));
    const sections = countChapterSections(html);
    // base game only (DLC off by default): every non-DLC chapter with steps
    const expected = ds3.chapters.filter(
      (c) => c.kind !== "dlc" && (ds3.steps.some((s) => s.chapter === c.id)),
    ).length;
    assert.ok(sections >= expected, `expected >= ${expected} chapter sections, got ${sections}`);
    assert.ok(html.includes("Do now"));
    assert.ok(html.includes("Missable now"));
    assert.ok(html.includes('aria-label="Warnings"'));
    store.reset();
  });

  test("deep-link step param pins the detail view, and the ViewToggle's navigation clears it", async () => {
    store.reset();
    const { routeTree } = await import("../routeTree.gen");
    // isServer: false — bun has no document, but the memory history lets us
    // exercise the browser commit path (commitLocation is a no-op otherwise).
    const router = createRouter({
      routeTree,
      isServer: false,
      origin: "http://localhost",
      history: createMemoryHistory({ initialEntries: ["/?step=reach.cemetery_of_ash"] }),
    });
    await router.load();
    // A deep link opens the detail view even with focusMode on…
    assert.equal(router.state.location.search.step, "reach.cemetery_of_ash");
    // …but the ViewToggle navigates home without the param, so FocusMode
    // renders again. (A plain same-route navigate keeps the existing search,
    // so the toggle must explicitly replace it with an empty one.)
    await router.navigate({ to: "/", search: {} });
    assert.equal(router.state.location.search.step, undefined);
    store.reset();
  });

  test("detail view keeps completed and route-hidden steps on the timeline", async () => {
    store.reset();
    store.setDone("reach.cemetery_of_ash", true);
    store.updateSettings({ focusMode: false, hideCompleted: true });
    const html = text(await renderApp("/"));
    // Hide-completed must not remove the card from the detail timeline.
    assert.ok(html.includes('id="step-reach.cemetery_of_ash"'));
    // Anri Route 1 is unchosen, so anri_horace.10 is route-hidden elsewhere;
    // the detail timeline still renders it, with its set-stage button.
    const routeHtml = text(await renderApp("/?step=anri_horace.10"));
    assert.ok(routeHtml.includes('id="step-anri_horace.10"'));
    assert.ok(routeHtml.includes("Set progress to this step"));
    store.reset();
  });

  test("quest log lists quests grouped by category and deep-links to a quest", async () => {
    const html = await renderApp("/quests");
    assert.ok(html.includes("Quest log"));
    assert.ok(html.includes("Main path"));
    assert.ok(html.includes("NPC quests"));
    assert.ok(html.includes("Anri of Astora and Horace"));
    assert.ok(!html.includes("Ashes of Ariandel")); // DLC off by default

    const quest = await renderApp("/quests/yoel_yuria");
    assert.ok(quest.includes("Yoel and Yuria of Londor"));
    assert.ok(quest.includes("Back to the quest log"));
  });

  test("quest log search param selects a quest", async () => {
    const html = await renderApp("/quests?q=anri_horace");
    assert.ok(html.includes("Anri of Astora and Horace"));
    assert.ok(html.includes("Route not chosen yet"));
  });

  test("endings page renders all endings and the ending choice selector", async () => {
    const html = await renderApp("/endings");
    for (const e of ds3.endings) {
      assert.ok(html.includes(e.label));
      assert.ok(html.includes(e.name));
    }
    assert.ok(html.includes("Ending choice"));
  });

  test("conflicts page renders severity groups and all conflicts", async () => {
    const html = await renderApp("/conflicts");
    assert.ok(html.includes("Never heal Dark Sigils"));
    for (const [sev] of Object.entries(ds3.meta.severities)) {
      assert.ok(html.includes(sev));
    }
  });

  test("settings page renders filters, route defaults and data actions", async () => {
    const html = text(await renderApp("/settings"));
    assert.ok(html.includes("Include DLC"));
    assert.ok(html.includes("Route defaults"));
    for (const group of ds3.route_groups) {
      assert.ok(html.includes(group.label));
    }
    assert.ok(html.includes("Reset progress"));
  });

  test("unknown quest id 404s (notFound)", async () => {
    const html = text(await renderApp("/quests/not-a-quest"));
    assert.ok(html.includes("This page went hollow"));
  });

  test("no duplicate element ids on any page (aria-controls targets stay unique)", async () => {
    store.reset();
    store.updateSettings({ focusMode: false });
    for (const path of ["/", "/quests", "/endings", "/conflicts", "/settings", "/quests/yoel_yuria"]) {
      const html = await renderApp(path);
      const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!);
      const duplicates = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
      assert.deepEqual(duplicates, [], `${path} has duplicate ids`);
    }
    store.reset();
  });
});
