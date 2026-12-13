/**
 * Component smoke tests: SSR-render the real UI components against the real
 * dataset and assert on the rendered markup. Deep behavior tests live in
 * src/lib/*.test.ts; this file guards the rendering layer.
 */
import { renderToString } from "react-dom/server";

import { test } from "bun:test";
import assert from "node:assert";

import { DoNowPanel } from "./DoNowPanel";
import { FocusView } from "./FocusView";
import { RouteSelector } from "./RouteSelector";
import { StepActionsProvider } from "./StepActions";
import { StepCard } from "./StepCard";
import { TimelineStrips } from "./TimelineStrips";
import { ds3, idx } from "../lib/model";
import { StoreProvider, status, store } from "../lib/store";

function wrap(ui: React.ReactNode) {
  return renderToString(
    <StoreProvider>
      <StepActionsProvider>{ui}</StepActionsProvider>
    </StoreProvider>,
  );
}

/** Strip React SSR comment markers between adjacent text nodes, unescape quotes. */
function text(html: string): string {
  return html.replace(/<!--.*?-->/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
}

test("StepCard renders a boss step with its boss name and a checkbox", () => {
  const boss = idx.stepById.get("boss.iudex_gundyr")!;
  const html = wrap(<StepCard step={boss} />);
  assert.ok(html.includes("Iudex Gundyr"));
  assert.ok(html.includes('role="checkbox"'));
});

test("StepCard shows the set-stage button only for the detail timeline", () => {
  const step = idx.stepById.get("anri_horace.04")!;
  const plain = wrap(<StepCard step={step} />);
  const detail = wrap(<StepCard step={step} showStageJump />);
  assert.ok(!plain.includes("Set progress to this step"));
  assert.ok(
    detail.includes("Set progress to this step in “Anri of Astora and Horace”"),
    "the detail timeline names the chain the button rewrites",
  );
});

test("StepCard renders a counted step with a counter instead of a checkbox", () => {  const yoel = idx.stepById.get("yoel_yuria.02")!;
  const html = wrap(<StepCard step={yoel} />);
  assert.ok(html.includes("Increase count"));
  assert.ok(!html.includes('role="checkbox"'));
});

test("StepCard renders deadline at-risk with a Do-before badge", () => {
  const yoel = idx.stepById.get("yoel_yuria.02")!;
  const html = wrap(<StepCard step={yoel} />);
  assert.ok(html.includes("Do before:"));
});

test("StepCard renders conflict chips with severity classes", () => {
  const withConf = ds3.steps.find((s) => (s.conflicts ?? []).length > 0)!;
  const html = wrap(<StepCard step={withConf} />);
  assert.ok(html.includes("chip-"));
});

test("StepCard dims a locked step and shows its first unmet requirement", () => {
  const step = ds3.steps.find((s) => (s.requires ?? []).length > 0)!;
  const html = wrap(<StepCard step={step} />);
  assert.ok(html.includes("Needs:"));
  assert.ok(html.includes("opacity-50"));
});

test("StepCard on a decision step of an unset group shows the route placeholder", () => {
  const anri = idx.stepById.get("anri_horace.04")!;
  const html = wrap(<StepCard step={anri} />);
  assert.ok(html.includes("Route not chosen yet"));
  assert.ok(html.includes("radiogroup"));
});

test("Do-now panel on a fresh load starts at Cemetery of Ash", () => {
  store.reset();
  const objectives = status.objectives(store.get());
  assert.ok(objectives.some((s) => s.id === "reach.cemetery_of_ash"));
  const html = wrap(<DoNowPanel onGoTo={() => {}} />);
  assert.ok(html.includes("Do now"));
  assert.ok(html.includes("Cemetery of Ash"));
});

test("Do-now panel shows multiple objectives after Gundyr and Firelink", () => {
  store.reset();
  store.setDone("boss.iudex_gundyr", true);
  store.setDone("reach.firelink_shrine", true);
  const objectives = status.objectives(store.get());
  assert.ok(objectives.length > 1);
  assert.ok(objectives.some((s) => s.id.startsWith("hawkwood")));
  store.reset();
});

test("Missable strip lists at-risk deadline steps on a fresh load", () => {
  store.reset();
  const missable = status.missableNow(store.get());
  assert.ok(missable.some((s) => s.id === "yoel_yuria.02"));
  const html = wrap(<TimelineStrips onGoTo={() => {}} />);
  assert.ok(html.includes("Missable now"));
});

test("RouteSelector renders one radio per option", () => {
  const html = wrap(<RouteSelector groupId="anri_routes" />);
  assert.equal((html.match(/role="radio"/g) ?? []).length, 2);
});

test("RouteSelector with allowNone offers a Not chosen option (mockup-d-settings)", () => {
  store.reset();
  store.setRoute("anri_routes", "anri_route_1");
  const html = wrap(<RouteSelector groupId="anri_routes" allowNone />);
  assert.equal((html.match(/role="radio"/g) ?? []).length, 3);
  assert.ok(html.includes("Not chosen"));
  store.clearRoute("anri_routes");
  store.reset();
});

test("FocusView reveals fresh paths on a first visit (mockup-d-focus)", () => {
  progressToSettlement(); // several paths open at once in the Settlement, none seen yet
  const html = text(wrap(<FocusView />));
  assert.ok(/new paths revealed/.test(html));
  assert.ok(html.includes("new")); // per-pill "new" tag
  store.reset();
});

test("FocusView shows the first available objective as the hero on a fresh load", () => {
  store.reset();
  const html = text(wrap(<FocusView />));
  assert.ok(html.includes("Area 1 of"));
  assert.ok(html.includes("Cemetery of Ash"));
  assert.ok(html.includes("Begin in the Cemetery of Ash."));
  assert.ok(html.includes('role="checkbox"'));
  assert.ok(html.includes("Also Open"));
  store.reset();
});

/** Complete every non-optional step up to and including reaching the Undead Settlement. */
function progressToSettlement() {
  store.reset();
  for (const id of [
    "reach.cemetery_of_ash",
    "boss.iudex_gundyr",
    "reach.firelink_shrine",
    "hawkwood.01",
    "hawkwood.02",
    "reach.high_wall",
    "greirat.01",
    "greirat.02",
    "greirat.03",
    "reach.tower_on_the_wall",
    "leonhard.01",
    "boss.vordt",
    "reach.undead_settlement",
  ]) {
    store.setDone(id, true);
  }
}

test("FocusView shows the hero objective and the other open paths in Also Open", () => {
  progressToSettlement();
  const html = text(wrap(<FocusView />));
  // current area is the Undead Settlement; yoel_yuria.01 is the first open step
  assert.ok(html.includes("Undead Settlement"));
  assert.ok(html.includes("Find Yoel of Londor"));
  // parallel open paths land in the rail
  assert.ok(html.includes("Talk to Siegward on the elevator"));
  store.reset();
});

test("FocusView pins the hero to a requested open objective", () => {
  progressToSettlement();
  const html = text(wrap(<FocusView focusStepId="siegward.01" />));
  const heroAt = html.indexOf('id="focus-siegward.01"');
  const pillAt = html.indexOf("Find Yoel of Londor");
  assert.ok(heroAt !== -1, "hero card missing");
  assert.ok(pillAt !== -1, "pill missing");
  assert.ok(heroAt < pillAt, "focused step should be the hero, not a pill");
  store.reset();
});

test("FocusView shows the area-clear state with a Travel button", () => {
  store.reset();
  store.setDone("reach.cemetery_of_ash", true);
  store.setDone("boss.iudex_gundyr", true);
  const html = text(wrap(<FocusView chapterId="cemetery_of_ash" />));
  assert.ok(html.includes("Area clear"));
  assert.ok(html.includes("Travel — Firelink Shrine"));
  store.reset();
});

test("FocusView renders a counter for counted steps", () => {
  progressToSettlement();
  store.setDone("yoel_yuria.01", true);
  const html = text(wrap(<FocusView focusStepId="yoel_yuria.02" />));
  assert.ok(html.includes("Increase count"));
  assert.ok(html.includes("Decrease count"));
  assert.ok(html.includes("0/5"));
  store.reset();
});
