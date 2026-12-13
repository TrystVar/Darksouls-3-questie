/**
 * Motion layer tests: the animation hooks are pure CSS + a little state, so
 * these pin the markup those classes and selectors depend on. A real transition
 * needs a browser, which is not available here — what is checked is that the
 * elements carry the attributes the stylesheet animates (`data-done`,
 * `data-open`, `data-state`) and that nothing animates that should not appear
 * in the first place.
 */
import { renderToString } from "react-dom/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { test } from "bun:test";
import assert from "node:assert";

import { Collapse } from "./motion";
import { CompletionVfx } from "./CompletionVfx";
import { ConfirmDialog } from "./ConfirmDialog";
import { DoNowPanel, MAX_SHOWN } from "./DoNowPanel";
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

test("Collapse stays mounted and marks its state so the height can animate", () => {
  const closed = renderToString(
    <Collapse open={false} id="panel">
      <p>hidden detail</p>
    </Collapse>,
  );
  assert.ok(closed.includes("hidden detail"), "closed content stays mounted to animate shut");
  assert.ok(/data-open="false"/.test(closed));
  assert.ok(/\binert\b/.test(closed), "closed panel must be inert (not tabbable)");

  const open = renderToString(
    <Collapse open id="panel">
      <p>hidden detail</p>
    </Collapse>,
  );
  assert.ok(/data-open="true"/.test(open));
  assert.ok(!/\binert\b/.test(open), "open panel must be interactive");
});

test("a completed step's text carries the strike-out attribute", () => {
  store.reset();
  const step = idx.stepById.get("boss.iudex_gundyr")!;
  const before = wrap(<StepCard step={step} />);
  assert.ok(
    /class="strike" data-done="false"/.test(before),
    "the line starts at zero width so it can draw on completion",
  );

  store.setDone(step.id, true);
  const after = wrap(<StepCard step={step} />);
  assert.ok(/class="strike" data-done="true"/.test(after));
  store.reset();
});

test("the checkbox tick is rendered in both states so it can scale in", () => {
  store.reset();
  const step = idx.stepById.get("boss.vordt")!;
  const html = wrap(<StepCard step={step} />);
  assert.ok(/class="tick" data-done="false"/.test(html));
  store.reset();
});

test("counter buttons dim and flag aria-disabled at their bounds", () => {
  store.reset();
  try {
    const step = idx.stepById.get("yoel_yuria.02")!;
    const atZero = wrap(<StepCard step={step} />);
    // At 0 the decrement is at its floor; the increment is still live.
    assert.ok(/aria-label="Decrease count" aria-disabled="true"/.test(atZero));
    assert.ok(!/aria-label="Increase count" aria-disabled="true"/.test(atZero));

    store.setCounter(step.id, step.count!);
    const atMax = wrap(<StepCard step={step} />);
    assert.ok(/aria-label="Increase count" aria-disabled="true"/.test(atMax));
    assert.ok(!/aria-label="Decrease count" aria-disabled="true"/.test(atMax));
  } finally {
    store.reset();
  }
});

test("ConfirmDialog renders inside the enter state and nothing when closed", () => {
  const open = renderToString(
    <ConfirmDialog open title="Hold on" onConfirm={() => {}} onCancel={() => {}} />,
  );
  assert.ok(open.includes("dialog-backdrop"));
  assert.ok(open.includes('data-state="enter"'));
  assert.ok(open.includes("dialog-panel"));

  const closed = renderToString(
    <ConfirmDialog open={false} title="Hold on" onConfirm={() => {}} onCancel={() => {}} />,
  );
  assert.equal(closed, "");
});

test("Do-now rows past the cap live in a collapse that is shut by default", () => {
  store.reset();
  try {
    const fresh = wrap(<DoNowPanel onGoTo={() => {}} />);
    // A fresh load has fewer objectives than the cap, so nothing is hidden yet.
    assert.ok(!fresh.includes("Show all"), "no expander before the cap is reached");

    // Advance the main path (DLC and optional content on) until the cap overflows.
    store.updateSettings({ includeDlc: true, includeOptional: true });
    for (const step of ds3.steps
      .filter((s) => s.quest === "main_path")
      .sort((a, b) => a.order - b.order)) {
      store.setDone(step.id, true);
      if (status.objectives(store.get()).length > MAX_SHOWN) break;
    }
    assert.ok(status.objectives(store.get()).length > MAX_SHOWN, "test needs a capped list");
    const html = wrap(<DoNowPanel onGoTo={() => {}} />);
    assert.ok(html.includes("Show all"), "expander appears past the cap");
    assert.ok(/aria-expanded="false"/.test(html), "expander starts collapsed");
    assert.ok(/data-open="false"[^>]*\binert\b/.test(html), "overflow rows are shut and inert");
  } finally {
    store.updateSettings({ includeDlc: false, includeOptional: false });
    store.reset();
  }
});

test("strip lists render inside an open disclosure, so they can also close smoothly", () => {
  store.reset();
  store.setDone("yoel_yuria.01", true);
  const html = wrap(<TimelineStrips onGoTo={() => {}} />);
  assert.ok(html.includes("Missable now"));
  assert.ok(/data-open="true"[^>]*class="disclose "/.test(html));
  // The toggle points at the panel it opens.
  const controls = /aria-controls="(strip-[^"]+)"/.exec(html);
  assert.ok(controls, "strip toggle has aria-controls");
  assert.ok(html.includes(`id="${controls[1]}"`), "controlled panel exists");
  store.reset();
});

test("CompletionVfx bursts gold and strikes the finished objective", () => {
  const step = idx.stepById.get("boss.vordt")!;
  const idle = renderToString(<CompletionVfx event={null} />);
  assert.ok(!idle.includes("completion-vfx"), "nothing is drawn before a completion");
  assert.ok(/aria-live="polite"/.test(idle), "the live region is always mounted");

  const burst = renderToString(<CompletionVfx event={{ id: 1, step }} />);
  assert.ok(burst.includes("completion-vfx"));
  assert.ok(burst.includes("vfx-flash"));
  assert.ok(burst.includes("vfx-ring"));
  assert.ok((burst.match(/class="vfx-spark"/g) ?? []).length === 16, "sparks fire");
  // The banner is the one place a completion is struck through on the focus
  // view, where completed steps are never rendered.
  assert.ok(/class="vfx-objective strike strike-draw" data-done="true"/.test(burst));
  assert.ok(burst.includes(step.text));
});

test("the disclosure class cannot collide with a Tailwind utility", () => {
  // Regression: `.collapse` is a Tailwind utility (visibility: collapse) and
  // hid every panel it was applied to. The class must stay unique.
  const css = readFileSync(join(import.meta.dir, "../index.css"), "utf8");
  assert.ok(css.includes(".disclose {"), "disclosure class is .disclose");
  assert.ok(!/^\.collapse\b/m.test(css), "do not reintroduce a .collapse class");
});
