/**
 * One quest's detail (spec §10 quest log): summary, characters, conflict chips,
 * progress and the quest's steps in timeline order as StepCards — the same card
 * component the timeline uses. Steps hidden by the current route or content
 * filters are not rendered.
 */
import { ConflictChips } from "./ConflictChips";
import { ProgressBar } from "./ProgressBar";
import { StepCard } from "./StepCard";
import { status, useProgress } from "../lib/store";
import type { Progress } from "../lib/progress";
import type { Quest, Step } from "../lib/model";

export function questVisibleSteps(quest: Quest, progress: Progress): Step[] {
  return quest.step_ids
    .map((id) => status.idx.stepById.get(id))
    .filter((s): s is Step => !!s)
    .filter((s) => status.isVisible(s, progress));
}

export function QuestDetail({ quest }: { quest: Quest }) {
  const progress = useProgress();
  const counts = status.questProgress(quest.id, progress);
  const steps = questVisibleSteps(quest, progress);
  const characters = quest.characters
    .map((cid) => status.idx.characterById.get(cid)?.name ?? cid)
    .join(", ");

  return (
    <article className="space-y-4" aria-labelledby={`quest-${quest.id}-heading`}>
      <header className="card p-4">
        <h2 id={`quest-${quest.id}-heading`} className="flex flex-wrap items-center gap-2 text-lg font-semibold">
          {quest.title}
          {quest.optional && (
            <span className="text-sm italic font-normal text-gold">optional</span>
          )}
        </h2>
        <p className="mt-1 text-sm text-muted">{quest.summary}</p>
        {characters && (
          <p className="mt-1.5 text-xs text-faint">
            <span className="font-semibold uppercase tracking-wider">Characters</span> — {characters}
          </p>
        )}
        <ConflictChips conflictIds={quest.conflicts} />
        <div className="mt-3">
          <ProgressBar
            counts={counts}
            label={`${quest.title} progress`}
            showOptional={progress.settings.includeOptional}
          />
        </div>
      </header>

      {steps.length === 0 ? (
        <p className="card p-4 text-sm text-faint">
          No steps to show — they are hidden by the current route or content filters.
        </p>
      ) : (
        <ol
          className="ml-5 space-y-2 border-l-2 pl-5"
          style={{ borderColor: "var(--hairline)" }}
          aria-label={`Steps of ${quest.title}`}
        >
          {steps.map((step) => (
            <li key={step.id} className="spine relative">
              <StepCard step={step} />
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}
