/**
 * SSR smoke tests for the Stage 3 part 2 pages (#15–#19): quest log detail,
 * endings, conflicts index, settings and global search — rendered against the
 * real dataset with the real store.
 */
import { renderToString } from "react-dom/server";

import { test } from "bun:test";
import assert from "node:assert";

import { ConflictsIndex } from "./ConflictsIndex";
import { EndingCard } from "./EndingCard";
import { GlobalSearch, SearchResults } from "./GlobalSearch";
import { QuestDetail } from "./QuestDetail";
import { SettingsPanel } from "./SettingsPanel";
import { StepActionsProvider } from "./StepActions";
import { StoreProvider, status, store } from "../lib/store";
import { ds3, idx } from "../lib/model";

function wrap(ui: React.ReactNode) {
  return renderToString(
    <StoreProvider>
      <StepActionsProvider>{ui}</StepActionsProvider>
    </StoreProvider>,
  );
}

/**
 * renderToString escapes apostrophes and inserts comment markers between
 * adjacent text nodes; normalize so plain-text assertions work.
 */
function text(html: string): string {
  return html
    .replace(/<!--.*?-->/g, "")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
}

test("QuestDetail renders the quest header and its steps as cards", () => {
  store.reset();
  const quest = idx.questById.get("yoel_yuria")!;
  const html = wrap(<QuestDetail quest={quest} />);
  assert.ok(html.includes(quest.title));
  assert.ok(html.includes(quest.summary));
  assert.ok(html.includes("Yoel")); // character names
  assert.ok(html.includes('id="step-yoel_yuria.02"'));
  assert.ok(html.includes("Do before:")); // deadline step inside the quest
});

test("QuestDetail for the Anri quest hides routed steps while the route is unset", () => {
  store.reset();
  const quest = idx.questById.get("anri_horace")!;
  const html = wrap(<QuestDetail quest={quest} />);
  assert.ok(!html.includes('id="step-anri_horace.10"')); // Route 1 step, hidden
  assert.ok(html.includes("Route not chosen yet")); // decision step placeholder
  store.reset();
});

test("Endings page cards show all four endings and the choice selector exists", () => {
  store.reset();
  const cards = text(
    ds3.endings.map((e) => wrap(<EndingCard ending={e} onGoTo={() => {}} />)).join(""),
  );
  for (const e of ds3.endings) {
    assert.ok(cards.includes(e.label));
    assert.ok(cards.includes(e.name));
  }
  // fresh load: no ending route chosen, so each card notes its final step is hidden
  assert.ok(cards.includes("The final step of this ending is hidden"));
});

test("Ending D is available with Anri Route 1 and shows its checklist", () => {
  store.reset();
  store.setRoute("anri_routes", "anri_route_1");
  store.setRoute("ending_choice", "ending_d");
  const endingD = idx.endingById.get("ending_d")!;
  const es = status.endingStatus(endingD, store.get());
  assert.ok(es.available);
  assert.ok(es.checklist.some((s) => s.id === "ending.d"));
  const html = wrap(<EndingCard ending={endingD} onGoTo={() => {}} />);
  assert.ok(!html.includes("Unavailable with your current routes"));
  store.reset();
});

test("Ending D explains it is unavailable with Anri Route 2 (acceptance #5)", () => {
  store.reset();
  store.setRoute("anri_routes", "anri_route_2");
  store.setRoute("ending_choice", "ending_d");
  const endingD = idx.endingById.get("ending_d")!;
  const es = status.endingStatus(endingD, store.get());
  assert.equal(es.available, false);
  assert.equal(es.excludedBy, "anri_route_2");
  const html = wrap(<EndingCard ending={endingD} onGoTo={() => {}} />);
  assert.ok(html.includes("Unavailable with your current routes"));
  assert.ok(html.includes("kill Aldrich together")); // says which route to change
  store.reset();
});

test("Ending checklist defers main-path steps to the timeline and toggles rows (mockup-d-endings)", () => {
  store.reset();
  store.setRoute("anri_routes", "anri_route_1");
  store.setRoute("ending_choice", "ending_d");
  const endingD = idx.endingById.get("ending_d")!;
  const html = text(wrap(<EndingCard ending={endingD} onGoTo={() => {}} />));
  assert.ok(/plus \d+ main-path step/.test(html));
  assert.ok(html.includes("tracked on the timeline"));
  assert.ok(html.includes('role="checkbox"')); // rows toggle completion in place
  store.reset();
});

test("Ending D notes Anri's route when it is not chosen (mockup-d-endings)", () => {
  store.reset();
  store.setRoute("ending_choice", "ending_d");
  const endingD = idx.endingById.get("ending_d")!;
  const html = text(wrap(<EndingCard ending={endingD} onGoTo={() => {}} />));
  assert.ok(html.includes("Route not chosen yet"));
  assert.ok(html.includes("Anri"));
  store.reset();
});

test("Conflicts index shows severity groups, counts, and collapsible entries", () => {
  store.reset();
  const html = text(
    wrap(<ConflictsIndex onGoToStep={() => {}} onGoToQuest={() => {}} />),
  );
  // Severity descriptions live inline in the group headers (mockup .lgd).
  for (const [sev, description] of Object.entries(ds3.meta.severities)) {
    assert.ok(html.includes(sev));
    assert.ok(html.includes(description));
  }
  assert.ok(html.includes("Never heal Dark Sigils")); // conflict title in the collapsed row
  assert.ok(!html.includes("Referenced by steps")); // detail hidden until expanded
  assert.ok(html.includes(`${ds3.conflicts.length} of ${ds3.conflicts.length} conflicts`));
  assert.ok(html.includes("aria-expanded")); // per-entry disclosure
});

test("Settings panel exposes every setting, all route groups and data actions", () => {
  store.reset();
  const html = text(wrap(<SettingsPanel />));
  assert.equal((html.match(/role="switch"/g) ?? []).length, 6);
  for (const group of ds3.route_groups) {
    assert.ok(html.includes(group.label));
  }
  assert.ok(html.includes("Route not chosen yet"));
  assert.ok(html.includes("Export progress"));
  assert.ok(html.includes("Import progress"));
  assert.ok(html.includes("Reset progress"));
  assert.ok(html.includes("saved in this browser only"));
  assert.ok(html.includes("Not chosen")); // mockup: routes can be reverted
  assert.ok(html.includes("Sources")); // mockup: sources panel on Settings
});

test("Settings route groups let you switch defaults (Heysel acceptance #7)", () => {
  store.reset();
  // default: sirris → heysel steps hidden
  const heyselStep = idx.stepById.get("heysel.01")!;
  assert.equal(status.isRouteVisible(heyselStep, store.get()), false);
  store.setRoute("heysel_vs_sirris", "heysel");
  assert.equal(status.isRouteVisible(heyselStep, store.get()), true);
  store.reset();
});

test("Global search renders nothing until a query is typed", () => {
  const html = wrap(<GlobalSearch onGoTo={() => {}} />);
  assert.ok(html.includes("Search steps, characters, bosses…"));
  assert.ok(!html.includes("Search results"));
});

test("Search results match steps, characters and bosses, and skip invisible steps", () => {
  store.reset();
  const yoel = wrap(<SearchResults query="yoel" onGoTo={() => {}} />);
  assert.ok(yoel.includes("Search results"));
  assert.ok(/yoel/i.test(yoel));
  assert.ok(!yoel.includes("No matches."));

  const boss = wrap(<SearchResults query="gundyr" onGoTo={() => {}} />);
  assert.ok(boss.includes("Iudex Gundyr"));

  // DLC-only boss is filtered out while "Include DLC" is off
  const dlcBoss = idx.stepById.get("boss.demon_prince")!;
  assert.ok(dlcBoss.boss?.name);
  const hidden = wrap(<SearchResults query="demon prince" onGoTo={() => {}} />);
  assert.ok(hidden.includes("No matches."));

  // nothing for a query with no hits
  const none = wrap(<SearchResults query="zzzzqqqq" onGoTo={() => {}} />);
  assert.ok(none.includes("No matches."));
  store.reset();
});
