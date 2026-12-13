/**
 * Endings page card (spec §8): label, name and requirements from the JSON, a
 * live checklist (the ending's steps plus their transitive requirements,
 * restricted to visible steps) with completion state, conflict chips, and —
 * when a route listed in `excludes` is selected — an explicit “Unavailable”
 * banner that says which route to change.
 */
import { ConflictChips } from "./ConflictChips";
import { ProgressBar } from "./ProgressBar";
import { TypeIcon } from "./icons";
import { status, useProgress } from "../lib/store";
import type { Ending, Step } from "../lib/model";

function routeOptionLabel(optionId: string): { groupLabel: string; optionLabel: string } {
  const groupId = status.idx.routeToGroup.get(optionId);
  const group = groupId ? status.idx.routeGroupById.get(groupId) : undefined;
  const option = group?.options.find((o) => o.id === optionId);
  return { groupLabel: group?.label ?? optionId, optionLabel: option?.label ?? optionId };
}

export function EndingCard({ ending, onGoTo }: { ending: Ending; onGoTo: (s: Step) => void }) {
  const progress = useProgress();
  const es = status.endingStatus(ending, progress);
  const done = es.checklist.filter((s) => status.isDone(s, progress)).length;
  const excluded = es.excludedBy ? routeOptionLabel(es.excludedBy) : undefined;
  const finalStepVisible = ending.steps.some((sid) => {
    const s = status.idx.stepById.get(sid);
    return s ? status.isVisible(s, progress) : false;
  });

  return (
    <article className="card p-4" aria-labelledby={`ending-${ending.id}-heading`}>
      <h2 id={`ending-${ending.id}-heading`} className="flex flex-wrap items-center gap-2 text-lg font-semibold">
        <span aria-hidden="true" style={{ color: "var(--gold)" }}>
          <TypeIcon type="ending" className="h-5 w-5" />
        </span>
        {ending.label} — {ending.name}
      </h2>
      <p className="mt-1.5 text-sm text-muted">{ending.requirements}</p>

      {!es.available && excluded && (
        <p
          role="status"
          className="mt-3 rounded-lg p-2.5 text-sm"
          style={{
            background: "color-mix(in oklab, var(--sev-fatal) 10%, transparent)",
            border: "1px solid var(--sev-fatal)",
            color: "var(--sev-fatal)",
          }}
        >
          <span aria-hidden="true">✖</span> Unavailable with your current routes — you selected “
          {excluded.optionLabel}”. Change {excluded.groupLabel} to make this ending possible.
        </p>
      )}

      <ConflictChips conflictIds={ending.conflicts} />

      {!finalStepVisible && (
        <p className="mt-2 text-xs text-faint">
          The final step of this ending is hidden by your current route choice — pick it in the
          Ending choice selector (above or in Settings) to reveal it.
        </p>
      )}

      <div className="mt-3">
        <ProgressBar
          counts={{ done, total: es.checklist.length, optionalDone: 0, optionalTotal: 0 }}
          label={`${ending.label} checklist`}
        />
      </div>

      {es.checklist.length === 0 ? (
        <p className="mt-3 text-sm text-faint">
          No checklist steps visible — the required steps are hidden by your current route or filters.
        </p>
      ) : (
        <ul className="mt-3 space-y-1" aria-label={`${ending.label} steps`}>
          {es.checklist.map((s) => {
            const done = status.isDone(s, progress);
            const chapter = status.idx.chapterById.get(s.chapter);
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onGoTo(s)}
                  className="tap flex w-full items-center gap-2.5 rounded-lg px-2 text-left"
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border"
                    style={{ borderColor: done ? "var(--ok)" : "var(--edge)", color: done ? "var(--ok)" : "var(--ember)" }}
                  >
                    {done ? "✓" : <TypeIcon type={s.type} className="h-4 w-4" />}
                  </span>
                  <span className={`min-w-0 flex-1 text-sm ${done ? "text-faint line-through" : ""}`}>
                    {s.text}
                  </span>
                  <span className="shrink-0 text-xs text-faint">{chapter?.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}
