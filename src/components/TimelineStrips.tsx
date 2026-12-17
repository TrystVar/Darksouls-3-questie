/**
 * “Missable now” and “Warnings” strips (spec §7/§8/§10): at the top of the
 * timeline, above the chapters. Collapsible; hidden entirely when empty. Tapping
 * an entry scrolls to the step in the timeline.
 */
import { useId, useState } from "react";

import { Collapse } from "./motion";
import { stepName } from "./StepCard";
import { status, useProgress } from "../lib/store";
import type { Step } from "../lib/model";

function Strip({
  title,
  glyph,
  chipClass,
  steps,
  tone,
  onGoTo,
}: {
  title: string;
  glyph: string;
  chipClass: string;
  steps: Step[];
  tone: "missable" | "fatal";
  onGoTo: (s: Step) => void;
}) {
  const [open, setOpen] = useState(true);
  const panelId = useId();
  const progress = useProgress();
  if (steps.length === 0) return null;

  return (
    <section
      aria-label={title}
      className="rounded-xl p-1"
      style={{
        background: `color-mix(in oklab, var(--${tone === "missable" ? "sev-missable" : "sev-fatal"}) 10%, transparent)`,
        border: `1px solid color-mix(in oklab, var(--${tone === "missable" ? "sev-missable" : "sev-fatal"}) 45%, transparent)`,
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`strip-${panelId}`}
        className="tap row-act flex w-full items-center gap-2 px-2 text-left"
        onClick={() => setOpen((v) => !v)}
      >
        <span className={`chip chip-${chipClass}`}>
          <span aria-hidden="true">{glyph}</span> {title}
        </span>
        <span className="text-xs text-muted">{steps.length}</span>
        <span className="ml-auto flex items-center gap-1 text-xs text-faint" aria-hidden="true">
          {open ? "hide" : "show"}
          <span className="chev" data-open={open}>
            ▸
          </span>
        </span>
      </button>
      <Collapse open={open} id={`strip-${panelId}`}>
        <ul className="mt-1 space-y-0.5 px-1 pb-1">
          {steps.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onGoTo(s)}
                className="tap row-act flex w-full items-center gap-2 px-2 text-left text-sm"
              >
                <span aria-hidden="true" style={{ color: `var(--${tone === "missable" ? "sev-missable" : "sev-fatal"})` }}>
                  {tone === "missable" && status.deadlineStatus(s, progress) === "missed" ? "✖" : glyph}
                </span>
                <span className="min-w-0 flex-1 truncate">{stepName(s)}</span>
                <span className="text-xs text-faint">
                  {status.idx.chapterById.get(s.chapter)?.name}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Collapse>
    </section>
  );
}

export function TimelineStrips({
  onGoTo,
  showWarnings = true,
}: {
  onGoTo: (s: Step) => void;
  /** The focus view keeps its rail to at-risk steps but hides warnings: they
   * belong to the detail timeline, and their bullets deep-link (?step=…) to
   * it, which would otherwise pull the player out of focus mode. */
  showWarnings?: boolean;
}) {
  const progress = useProgress();
  const missable = status.missableNow(progress);
  const warnings = status.warnings(progress);
  if (missable.length === 0 && (!showWarnings || warnings.length === 0)) return null;
  return (
    <div className="space-y-2">
      <Strip
        title="Missable now"
        glyph="⌛"
        chipClass="missable"
        tone="missable"
        steps={missable}
        onGoTo={onGoTo}
      />
      {showWarnings && (
        <Strip
          title="Warnings"
          glyph="⚠"
          chipClass="fatal"
          tone="fatal"
          steps={warnings}
          onGoTo={onGoTo}
        />
      )}
    </div>
  );
}
