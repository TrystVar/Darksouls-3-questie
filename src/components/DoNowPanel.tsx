/**
 * Do-now panel (spec §7/§10): every currently available objective, sorted by
 * timeline order with at-risk / conflicted objectives pinned on top, grouped by
 * chapter, capped at ~12 entries with a “Show all” expander. Tapping an entry
 * scrolls to the step in the timeline. State changes are announced via
 * aria-live.
 */
import { useMemo, useState } from "react";

import { TYPE_LABELS, TypeIcon } from "./icons";
import { stepName } from "./StepCard";
import { status, useProgress } from "../lib/store";
import type { Step } from "../lib/model";

const MAX_SHOWN = 12;

function ObjectiveRow({ step, onGoTo }: { step: Step; onGoTo: (s: Step) => void }) {
  const progress = useProgress();
  const dl = status.deadlineStatus(step, progress);
  const conflicted = status.hasWarningConflict(step);
  const pinned = dl === "at-risk" || dl === "missed" || conflicted;
  return (
    <li>
      <button
        type="button"
        onClick={() => onGoTo(step)}
        className="tap flex w-full items-center gap-2.5 rounded-lg px-2 text-left"
      >
        <span
          aria-hidden="true"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border"
          style={{ borderColor: "var(--edge)", color: "var(--ember)" }}
        >
          <TypeIcon type={step.type} className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1 text-sm">
          <span className="block truncate">{stepName(step)}</span>
          <span className="block truncate text-xs text-faint">
            {TYPE_LABELS[step.type] ?? step.type}
            {step.character && ` · ${status.idx.characterById.get(step.character)?.name ?? ""}`}
          </span>
        </span>
        {pinned && (
          <span
            className={`chip chip-${dl === "missed" ? "fatal" : dl === "at-risk" ? "missable" : "exclusive"}`}
          >
            <span aria-hidden="true">
              {dl === "missed" ? "✖" : dl === "at-risk" ? "⌛" : "⚠"}
            </span>{" "}
            {dl === "missed" ? "missed" : dl === "at-risk" ? "at risk" : "conflict"}
          </span>
        )}
      </button>
    </li>
  );
}

export function DoNowPanel({ onGoTo }: { onGoTo: (s: Step) => void }) {
  const progress = useProgress();
  const [expanded, setExpanded] = useState(false);
  const objectives = useMemo(() => status.objectives(progress), [progress]);

  const shown = expanded ? objectives : objectives.slice(0, MAX_SHOWN);
  const hidden = objectives.length - shown.length;

  const byChapter = useMemo(() => {
    const groups: { chapterId: string; steps: Step[] }[] = [];
    for (const step of shown) {
      const last = groups[groups.length - 1];
      if (last && last.chapterId === step.chapter) last.steps.push(step);
      else groups.push({ chapterId: step.chapter, steps: [step] });
    }
    return groups;
  }, [shown]);

  return (
    <section
      aria-labelledby="donow-heading"
      className="card p-4"
    >
      <h2 id="donow-heading" className="text-sm font-semibold uppercase tracking-wider text-gold">
        Do now
      </h2>
      <p className="sr-only" aria-live="polite">
        {objectives.length} objectives currently available
      </p>
      {objectives.length === 0 ? (
        <p className="mt-2 text-sm text-faint">
          Nothing is available right now — progress the main path to unlock more.
        </p>
      ) : (
        <div className="mt-1">
          {byChapter.map((g) => (
            <div key={g.chapterId} className="mt-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-faint">
                {status.idx.chapterById.get(g.chapterId)?.name ?? g.chapterId}
              </p>
              <ul className="mt-0.5">
                {g.steps.map((s) => (
                  <ObjectiveRow key={s.id} step={s} onGoTo={onGoTo} />
                ))}
              </ul>
            </div>
          ))}
          {hidden > 0 && (
            <button
              type="button"
              className="tap mt-1 w-full rounded-lg text-sm font-medium underline underline-offset-4"
              onClick={() => setExpanded(true)}
            >
              Show all {objectives.length} objectives
            </button>
          )}
          {expanded && objectives.length > MAX_SHOWN && (
            <button
              type="button"
              className="tap mt-1 w-full rounded-lg text-sm font-medium underline underline-offset-4"
              onClick={() => setExpanded(false)}
            >
              Show fewer
            </button>
          )}
        </div>
      )}
    </section>
  );
}
