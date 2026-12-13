/**
 * Static accessibility guards (spec §12, issue #20): scan the SSR markup of
 * the interactive components for the invariants Lighthouse/axe check —
 * accessible names on controls, valid aria states, dialog semantics. A real
 * Lighthouse run is not possible in this sandbox (no browser), so these pin
 * the markup-level rules; the color rules are pinned in contrast.test.ts.
 */
import { renderToString } from "react-dom/server";

import { test } from "bun:test";
import assert from "node:assert";

import { ConfirmDialog } from "./ConfirmDialog";
import { DoNowPanel } from "./DoNowPanel";
import { RouteSelector } from "./RouteSelector";
import { StepActionsProvider } from "./StepActions";
import { StepCard } from "./StepCard";
import { TimelineStrips } from "./TimelineStrips";
import { StoreProvider, status, store } from "../lib/store";
import { idx } from "../lib/model";

function wrap(ui: React.ReactNode) {
  return renderToString(
    <StoreProvider>
      <StepActionsProvider>{ui}</StepActionsProvider>
    </StoreProvider>,
  );
}

/** All <button> opening tags in the markup. */
function buttons(html: string): string[] {
  return [...html.matchAll(/<button\b[^>]*>/g)].map((m) => m[0]);
}

/** Accessible name inputs for a button: label text, aria-label(edby), content. */
function buttonNameSources(tag: string, html: string): { labelled: boolean; text: boolean } {
  const labelled =
    /\baria-label=/.test(tag) || /\baria-labelledby=/.test(tag) || /\btitle=/.test(tag);
  const i = html.indexOf(tag);
  const end = html.indexOf("</button>", i);
  const inner = html.slice(i + tag.length, end === -1 ? undefined : end);
  const text = inner
    .replace(/<[^>]*>/g, "")
    .replace(/&[a-z#0-9]+;/g, "")
    .trim()
    .length > 0;
  return { labelled, text };
}

function assertButtonsNamed(html: string, context: string) {
  for (const tag of buttons(html)) {
    const { labelled, text } = buttonNameSources(tag, html);
    assert.ok(
      labelled || text,
      `${context}: button without an accessible name: ${tag}`,
    );
  }
}

function assertValidAriaStates(html: string, context: string) {
  const states = [...html.matchAll(/aria-(?:expanded|checked|selected)="([^"]*)"/g)].map(
    (m) => m[1],
  );
  for (const v of states) {
    assert.ok(
      v === "true" || v === "false",
      `${context}: invalid aria state value "${v}"`,
    );
  }
}

test("StepCard markup: every button is named and aria states are valid", () => {
  store.reset();
  const html =
    wrap(<StepCard step={idx.stepById.get("boss.iudex_gundyr")!} />) +
    wrap(<StepCard step={idx.stepById.get("yoel_yuria.02")!} />) +
    wrap(<StepCard step={idx.stepById.get("anri_horace.04")!} />);
  assertButtonsNamed(html, "StepCard");
  assertValidAriaStates(html, "StepCard");
});

test("DoNowPanel announces objectives via aria-live", () => {
  store.reset();
  const html = wrap(<DoNowPanel onGoTo={() => {}} />);
  assert.ok(/aria-live="(polite|assertive)"/.test(html));
  assertButtonsNamed(html, "DoNowPanel");
});

test("TimelineStrips entries are named buttons with valid aria-expanded", () => {
  store.reset();
  // Yoel's level-ups become at-risk once his first talk is done, so the
  // "Missable now" strip has a real entry to render.
  store.setDone("yoel_yuria.01", true);
  const html = wrap(<TimelineStrips onGoTo={() => {}} />);
  assert.ok(html.includes("Missable now"), "strip should render an at-risk step");
  assertButtonsNamed(html, "TimelineStrips");
  assertValidAriaStates(html, "TimelineStrips");
  store.reset();
});

test("RouteSelector renders a radiogroup with named radio buttons", () => {
  store.reset();
  const html = wrap(<RouteSelector groupId="anri_routes" />);
  assert.ok(html.includes('role="radiogroup"'));
  assertButtonsNamed(html, "RouteSelector");
  assertValidAriaStates(html, "RouteSelector");
});

test("ConfirmDialog has dialog semantics and named actions", () => {
  const html = renderToString(
    <ConfirmDialog
      open
      title="Completing this may lock you out of…"
      confirmLabel="Complete anyway"
      cancelLabel="Cancel"
      onConfirm={() => {}}
      onCancel={() => {}}
    >
      <p>Yoel’s five level-ups end when the Abyss Watchers die.</p>
    </ConfirmDialog>,
  );
  assert.ok(html.includes('role="dialog"'));
  assert.ok(html.includes('aria-modal="true"'));
  assertButtonsNamed(html, "ConfirmDialog");
});
