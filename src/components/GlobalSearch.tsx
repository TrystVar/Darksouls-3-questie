/**
 * Global search (spec §10): matches step text, character names, quest titles
 * and boss names; results link to the step in the timeline (via onGoTo) and
 * are filtered by current visibility so every hit actually renders there.
 */
import { useMemo, useState } from "react";

import { TYPE_LABELS, TypeIcon } from "./icons";
import { stepName } from "./StepCard";
import { searchSteps } from "../lib/search";
import { status, useProgress } from "../lib/store";
import type { Step } from "../lib/model";

const MAX_RESULTS = 12;

export function SearchResults({ query, onGoTo }: { query: string; onGoTo: (s: Step) => void }) {
  const progress = useProgress();
  const hits = useMemo(
    () =>
      searchSteps(query)
        .filter((h) => status.isVisible(h.step, progress))
        .slice(0, MAX_RESULTS),
    [query, progress],
  );

  if (query.trim().length < 2) return null;

  return (
    <ul
      aria-label="Search results"
      className="card absolute right-0 top-full z-40 mt-2 max-h-[60vh] w-full min-w-64 overflow-y-auto p-1 shadow-xl sm:w-96"
      style={{ boxShadow: `0 8px 32px var(--shadow)` }}
    >
      {hits.length === 0 ? (
        <li className="px-3 py-2 text-sm text-faint">No matches.</li>
      ) : (
        hits.map(({ step, kind }) => {
          const quest = status.idx.questById.get(step.quest);
          const chapter = status.idx.chapterById.get(step.chapter);
          return (
            <li key={step.id}>
              <button
                type="button"
                className="tap flex w-full items-center gap-2.5 rounded-lg px-2 text-left"
                onClick={() => onGoTo(step)}
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border"
                  style={{ borderColor: "var(--edge)", color: "var(--ember)" }}
                >
                  <TypeIcon type={step.type} className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{stepName(step)}</span>
                  <span className="block truncate text-xs text-faint">
                    {TYPE_LABELS[step.type] ?? step.type}
                    {kind === "character" || kind === "quest" ? ` · matched ${kind}` : ""}
                    {` · ${quest?.category === "main" ? chapter?.name : quest?.title}`}
                  </span>
                </span>
              </button>
            </li>
          );
        })
      )}
    </ul>
  );
}

export function GlobalSearch({ onGoTo }: { onGoTo: (s: Step) => void }) {
  const [query, setQuery] = useState("");
  return (
    <div className="relative min-w-32 flex-1">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search steps, characters, bosses…"
        aria-label="Search steps, characters, quests and bosses"
        className="w-full rounded-lg border border-edge bg-paper2 px-3 text-sm"
        style={{ minHeight: 44 }}
      />
      {query.trim().length >= 2 && (
        <SearchResults
          query={query}
          onGoTo={(s) => {
            setQuery("");
            onGoTo(s);
          }}
        />
      )}
    </div>
  );
}
