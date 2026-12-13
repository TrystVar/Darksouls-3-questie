/**
 * Quest log (spec §10): quests grouped by category (Main path, NPC quests, DLC)
 * with their progress, character filter chips, and the selected quest's steps
 * on the right — the same StepCard the timeline uses. The selection is a
 * search param (?q=<quest id>) so it deep-links.
 */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { OverallProgress } from "../../components/ProgressBar";
import { QuestDetail } from "../../components/QuestDetail";
import { ds3, idx } from "../../lib/model";
import { status, useProgress } from "../../lib/store";

export const Route = createFileRoute("/quests/")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => ({
    q: typeof search.q === "string" ? search.q : undefined,
  }),
  component: QuestLogPage,
});

const CATEGORY_LABELS: Record<string, string> = {
  main: "Main path",
  npc: "NPC quests",
  dlc: "DLC",
};

function CharacterChips({
  selected,
  onToggle,
}: {
  selected: string[];
  onToggle: (characterId: string) => void;
}) {
  return (
    <div role="group" aria-label="Filter quests by character" className="flex flex-wrap gap-1.5">
      {ds3.characters.map((c) => {
        const on = selected.includes(c.id);
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            className="tap act rounded-full px-2.5 text-xs font-medium"
            style={
              on
                ? {
                    background: "color-mix(in oklab, var(--ember) 24%, transparent)",
                    border: "1px solid var(--ember)",
                    color: "var(--ink)",
                  }
                : { background: "transparent", border: "1px solid var(--edge)", color: "var(--muted)" }
            }
            onClick={() => onToggle(c.id)}
          >
            {c.name}
          </button>
        );
      })}
    </div>
  );
}

function QuestLogPage() {
  const progress = useProgress();
  const { q } = Route.useSearch();
  const [characterFilter, setCharacterFilter] = useState<string[]>([]);

  const selectedQuest = q ? idx.questById.get(q) : undefined;
  const includeDlc = progress.settings.includeDlc;

  const filteredQuests = idx.questsSorted.filter((quest) => {
    if (quest.category === "dlc" && !includeDlc) return false;
    if (characterFilter.length === 0) return true;
    return quest.characters.some((cid) => characterFilter.includes(cid));
  });

  const categories = ["main", "npc", ...(includeDlc ? ["dlc"] : [])];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6">
      <header className="space-y-3">
        {/* Page head in the mockup's Focus visual language (kicker · rule · note). */}
        <div>
          <p className="text-xs uppercase tracking-[0.42em] text-faint">Reference · the ledger</p>
          <h1 className="mt-1 text-xl font-semibold">Quest log</h1>
          <p className="mt-1 text-sm italic text-muted">
            Every quest with its progress and steps, rendered from the data.
          </p>
        </div>
        <CharacterChips
          selected={characterFilter}
          onToggle={(cid) =>
            setCharacterFilter((prev) =>
              prev.includes(cid) ? prev.filter((c) => c !== cid) : [...prev, cid],
            )
          }
        />
        {characterFilter.length > 0 && (
          <button
            type="button"
            className="act text-xs text-muted underline underline-offset-2"
            onClick={() => setCharacterFilter([])}
          >
            Clear character filter ({characterFilter.length})
          </button>
        )}
        {/* Journey progress (mockup sidebar) */}
        <OverallProgress />
      </header>

      <div className="grid items-start gap-4 md:grid-cols-[260px_1fr]">
        <nav aria-label="Quests" className="card p-3 md:sticky md:top-20">
          {categories.map((category) => {
            const quests = filteredQuests.filter((quest) => quest.category === category);
            if (quests.length === 0) return null;
            return (
              <section key={category} className="mt-3 first:mt-0">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-faint">
                  {CATEGORY_LABELS[category] ?? category}
                </h2>
                <ul className="mt-1 space-y-1">
                  {quests.map((quest) => {
                    const counts = status.questProgress(quest.id, progress);
                    const active = quest.id === selectedQuest?.id;
                    const pct = counts.total
                      ? Math.round((100 * counts.done) / counts.total)
                      : 0;
                    return (
                      <li key={quest.id}>
                        <Link
                          to="/quests"
                          search={{ q: quest.id }}
                          className="tap row-act flex w-full flex-col gap-1 px-2 py-1.5 text-left"
                          style={
                            active
                              ? {
                                  background: "color-mix(in oklab, var(--ember) 20%, transparent)",
                                  color: "var(--ink)",
                                }
                              : { color: "var(--muted)" }
                          }
                        >
                          <span className="flex min-w-0 items-baseline gap-2">
                            <span className="min-w-0 flex-1 truncate text-sm">{quest.title}</span>
                            {quest.optional && (
                              <span className="shrink-0 text-xs italic text-gold">optional</span>
                            )}
                          </span>
                          {/* Count + thin inline progress bar (mockup .qmeta). */}
                          <span className="flex items-center gap-2">
                            <span className="shrink-0 text-xs tabular-nums">
                              {counts.done}/{counts.total}
                            </span>
                            <span
                              className="h-0.5 flex-1 overflow-hidden"
                              style={{ background: "color-mix(in oklab, var(--edge) 40%, transparent)" }}
                            >
                              <span
                                className="progress-fill block h-full"
                                style={{ width: `${pct}%`, background: "var(--gold)" }}
                              />
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          {filteredQuests.length === 0 && (
            <p className="text-sm text-faint">No quests match the current filters.</p>
          )}
        </nav>

        {selectedQuest ? (
          <QuestDetail quest={selectedQuest} />
        ) : (
          <div className="card p-6 text-sm text-faint md:min-h-48">
            Select a quest to see its summary and steps.
          </div>
        )}
      </div>

      {/* Selected quest changes are announced for screen readers. */}
      <p className="sr-only" aria-live="polite">
        {selectedQuest ? `Selected quest: ${selectedQuest.title}` : "No quest selected"}
      </p>
    </div>
  );
}
