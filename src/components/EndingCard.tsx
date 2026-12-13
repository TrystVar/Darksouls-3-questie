/**
 * Endings page card (spec §8, mockup-d-endings): label, name and requirements
 * from the JSON, a live checklist with toggleable completion — the ending's own
 * steps plus their non-main-path requirements (main-path backbone steps are
 * summarized as "…plus N main-path steps — tracked on the timeline"), direct
 * ending steps first — conflict chips, and — when a route listed in `excludes`
 * is selected — an explicit “Unavailable” banner that says which route to
 * change.
 */
import { ConflictChips } from "./ConflictChips";
import { ProgressBar } from "./ProgressBar";
import { TypeIcon } from "./icons";
import { useStepActions } from "./StepActions";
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
  const { toggleStep } = useStepActions();
  const es = status.endingStatus(ending, progress);
  const excluded = es.excludedBy ? routeOptionLabel(es.excludedBy) : undefined;

  // Mockup-d-endings: the checklist keeps the ending's own steps and non-main-
  // path requirements; the main-path backbone is summarized in a note instead.
  const direct = new Set(ending.steps);
  const checklist = es.checklist.filter(
    (s) => s.quest !== "main_path" || direct.has(s.id),
  );
  const mainPathCount = es.checklist.length - checklist.length;
  // Direct ending steps first, the rest in timeline order.
  checklist.sort((a, b) => {
    const d = (direct.has(a.id) ? 0 : 1) - (direct.has(b.id) ? 0 : 1);
    return d !== 0 ? d : a.order - b.order;
  });

  const done = checklist.filter((s) => status.isDone(s, progress)).length;
  const finalStepVisible = ending.steps.some((sid) => {
    const s = status.idx.stepById.get(sid);
    return s ? status.isVisible(s, progress) : false;
  });
  const anriUnset =
    ending.id === "ending_d" && status.effectiveRoute("anri_routes", progress) === undefined;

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
          <span aria-hidden="true">⚠</span> Unavailable with your current routes — you selected “
          {excluded.optionLabel}”. Change {excluded.groupLabel} to make this ending possible.
        </p>
      )}

      <ConflictChips conflictIds={ending.conflicts} />

      {anriUnset && (
        <p className="mt-2 text-xs italic text-faint">
          Route not chosen yet — Anri’s steps appear once you pick her route above.
        </p>
      )}
      {!finalStepVisible && !anriUnset && (
        <p className="mt-2 text-xs text-faint">
          The final step of this ending is hidden by your current route choice — pick it in the
          Ending choice selector (above or in Settings) to reveal it.
        </p>
      )}

      <div className="mt-3">
        <ProgressBar
          counts={{ done, total: checklist.length, optionalDone: 0, optionalTotal: 0 }}
          label={`${ending.label} checklist`}
        />
      </div>

      {checklist.length === 0 ? (
        <p className="mt-3 text-sm text-faint">
          No checklist steps visible — the required steps are hidden by your current route or filters.
        </p>
      ) : (
        <ul className="mt-3 space-y-1" aria-label={`${ending.label} steps`}>
          {checklist.map((s) => {
            const done = status.isDone(s, progress);
            const chapter = status.idx.chapterById.get(s.chapter);
            return (
              <li key={s.id} className="flex items-start gap-2.5 border-t border-hairline pt-1">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={done}
                  aria-label={done ? `Mark “${s.text}” as not done` : `Complete “${s.text}”`}
                  onClick={() => toggleStep(s)}
                  className="tap check-act mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs"
                  style={{
                    borderColor: done ? "var(--vfx-gold)" : "var(--ember)",
                    background: done
                      ? "color-mix(in oklab, var(--vfx-gold) 28%, transparent)"
                      : "transparent",
                    color: done ? "var(--vfx-gold)" : "var(--ember)",
                  }}
                >
                  <span aria-hidden="true" className="tick" data-done={done}>
                    ✓
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onGoTo(s)}
                  className="tap row-act flex min-w-0 flex-1 items-center gap-2.5 px-1 text-left"
                >
                  <span className={`min-w-0 flex-1 text-sm ${done ? "text-faint" : ""}`}>
                    <span className="strike" data-done={done}>
                      {s.text}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-faint">{chapter?.name}</span>
                </button>
              </li>
            );
          })}
          {mainPathCount > 0 && (
            <li className="border-t border-dashed border-edge pt-2 text-xs italic text-faint">
              …plus {mainPathCount} main-path step{mainPathCount === 1 ? "" : "s"} through the Soul
              of Cinder — tracked on the timeline.
            </li>
          )}
        </ul>
      )}
    </article>
  );
}
