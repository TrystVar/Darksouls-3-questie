/**
 * Completion VFX (src/index.css → “Completion VFX”): the gold flash, rings,
 * sparks and banner that fire when an objective is finished. Driven entirely by
 * one state value in StepActionsProvider, so every way of completing a step —
 * the timeline checkbox, the focus-view seal, a counter hitting its target, a
 * confirmed deadline override — gets the same payoff.
 *
 * Decorative layers are aria-hidden; the banner is a live region so the
 * completion is also announced. prefers-reduced-motion keeps only the banner.
 */
import type { CSSProperties } from "react";

import { usePresence } from "./motion";
import type { Step } from "../lib/model";

/** Gold sparks thrown out of the burst. */
const SPARKS = 16;

export interface Celebration {
  /** Increments per completion so repeat bursts restart their animation. */
  id: number;
  step: Step;
}

export function CompletionVfx({ event }: { event: Celebration | null }) {
  const presence = usePresence(!!event, 120);

  return (
    <>
      {/* Always-mounted live region: mounting a live region together with its
          text is announced inconsistently, a stable one is not. */}
      <p className="sr-only" aria-live="polite">
        {event ? `Objective complete: ${event.step.text}` : ""}
      </p>

      {presence.mounted && event && (
        <div
          key={event.id}
          className="vfx-layer"
          data-state={presence.state}
          data-testid="completion-vfx"
        >
          <span aria-hidden="true" className="vfx-flash" />
          <span aria-hidden="true" className="vfx-ring" />
          <span aria-hidden="true" className="vfx-ring vfx-ring-late" />
          <span aria-hidden="true" className="vfx-sparks">
            {Array.from({ length: SPARKS }, (_, i) => (
              <span
                key={i}
                className="vfx-spark"
                style={{ "--i": i } as CSSProperties}
              />
            ))}
          </span>
          <p className="vfx-banner">
            <span className="vfx-kicker">Objective complete</span>
            {/* The finishing move: the line draws across the objective as it
                lands, so completion is visible even in the focus view. The
                banner is created already-complete, so it animates the line
                (`strike-draw`) rather than transitioning it. */}
            <span className="vfx-objective strike strike-draw" data-done="true">
              {event.step.text}
            </span>
          </p>
        </div>
      )}
    </>
  );
}
