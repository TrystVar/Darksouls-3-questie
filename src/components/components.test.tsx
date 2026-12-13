/**
 * Component smoke tests: SSR-render the real UI components against the real
 * dataset and assert on the rendered markup. Deep behavior tests live in
 * src/lib/*.test.ts; this file guards the rendering layer.
 */
import { renderToString } from "react-dom/server";

import { test } from "bun:test";
import assert from "node:assert";

import { DoNowPanel } from "./DoNowPanel";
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

test("StepCard renders a boss step with its boss name and a checkbox", () => {
  const boss = idx.stepById.get("boss.iudex_gundyr")!;
  const html = wrap(<StepCard step={boss} />);
  assert.ok(html.includes("Iudex Gundyr"));
  assert.ok(html.includes('role="checkbox"'));
});

test("StepCard renders a counted step with a counter instead of a checkbox", () => {
  const yoel = idx.stepById.get("yoel_yuria.02")!;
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
