/**
 * Conflicts reference index (spec §8): a secondary page — the primary conflict
 * display is inline in the timeline. Grouped by severity with the legend from
 * meta.severities, a text search over titles/descriptions, and for each entry
 * the quests it affects plus every step that references it. Steps and quests
 * are opened through the callbacks so the page itself stays router-free.
 */
import { useMemo, useState } from "react";

import { SEVERITY_ORDER, severityGlyph } from "./severities";
import { stepName } from "./StepCard";
import { ds3, idx } from "../lib/model";
import type { Conflict, Quest, Step } from "../lib/model";

export interface ConflictsIndexProps {
  /** open the step in the timeline */
  onGoToStep: (step: Step) => void;
  /** open the quest in the quest log */
  onGoToQuest: (quest: Quest) => void;
}

function matchesQuery(c: Conflict, q: string): boolean {
  const affects = c.affects
    .map((qid) => idx.questById.get(qid)?.title ?? "")
    .join(" ");
  return (
    c.title.toLowerCase().includes(q) ||
    c.description.toLowerCase().includes(q) ||
    c.resolution.toLowerCase().includes(q) ||
    affects.toLowerCase().includes(q)
  );
}

function ConflictEntry({
  conflict,
  open,
  onToggle,
  onGoToStep,
  onGoToQuest,
}: { conflict: Conflict; open: boolean; onToggle: () => void } & ConflictsIndexProps) {
  const referencingSteps = useMemo(
    () =>
      ds3.steps
        .filter((s) => (s.conflicts ?? []).includes(conflict.id))
        .sort((a, b) => a.order - b.order),
    [conflict.id],
  );

  return (
    <li className="card p-3.5">
      {/* Collapsed row (mockup .citem): severity chip + title, chevron expands
          the description, resolution, affected quests and referencing steps. */}
      <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`conflict-entry-${conflict.id}`}
          onClick={onToggle}
          className="tap -ml-2 flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left"
        >
          <span
            aria-hidden="true"
            className="text-xs transition-transform"
            style={{ transform: open ? "rotate(90deg)" : "none", color: "var(--faint)" }}
          >
            ▸
          </span>
          <span className={`chip chip-${conflict.severity}`}>
            <span aria-hidden="true">{severityGlyph(conflict.severity)}</span> {conflict.severity}
          </span>
          <span className="min-w-0 flex-1">{conflict.title}</span>
        </button>
      </h3>
      {open && (
        <div id={`conflict-entry-${conflict.id}`} className="rise">
          <p className="mt-1.5 text-sm">{conflict.description}</p>
          <p className="mt-1.5 text-sm">
            <span className="font-medium">Resolution:</span> {conflict.resolution}
          </p>

          {conflict.affects.length > 0 && (
            <div className="mt-2 text-xs">
              <span className="font-semibold uppercase tracking-wider text-faint">Affects</span>
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {conflict.affects.map((qid) => {
                  const quest = idx.questById.get(qid);
                  return (
                    <li key={qid}>
                      {quest ? (
                        <button
                          type="button"
                          className="tap rounded-lg border border-edge px-2.5 text-muted"
                          onClick={() => onGoToQuest(quest)}
                        >
                          {quest.title}
                        </button>
                      ) : (
                        <span className="text-faint">{qid}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {referencingSteps.length > 0 && (
            <div className="mt-2 text-xs">
              <span className="font-semibold uppercase tracking-wider text-faint">
                Referenced by steps
              </span>
              <ul className="mt-1 space-y-0.5">
                {referencingSteps.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      className="tap flex w-full items-center gap-2 rounded-lg px-1 text-left text-muted"
                      onClick={() => onGoToStep(s)}
                    >
                      <span
                        aria-hidden="true"
                        style={{ color: `var(--sev-${conflict.severity})` }}
                      >
                        {severityGlyph(conflict.severity)}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{stepName(s)}</span>
                      <span className="shrink-0 text-faint">
                        {idx.chapterById.get(s.chapter)?.name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {conflict.confidence && (
            <p className="mt-1.5 text-xs text-faint">
              Unverified detail (confidence: {conflict.confidence}).
            </p>
          )}
        </div>
      )}
    </li>
  );
}

export function ConflictsIndex({ onGoToStep, onGoToQuest }: ConflictsIndexProps) {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? ds3.conflicts.filter((c) => matchesQuery(c, q)) : ds3.conflicts;
  }, [query]);

  const searching = query.trim().length > 0;

  const groups = useMemo(() => {
    const known = SEVERITY_ORDER.filter((sev) => filtered.some((c) => c.severity === sev));
    const extra = [...new Set(filtered.map((c) => c.severity).filter((s) => !SEVERITY_ORDER.includes(s)))].sort();
    return [...known, ...extra].map(
      (sev) => ({ severity: sev, conflicts: filtered.filter((c) => c.severity === sev) }),
    );
  }, [filtered]);

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="conflict-search" className="text-sm font-medium">
          Search conflicts
        </label>
        <input
          id="conflict-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Title, description or quest…"
          className="mt-1 w-full rounded-lg border border-edge bg-paper2 px-3 text-sm"
          style={{ minHeight: 44 }}
        />
        <p aria-live="polite" className="mt-1 text-xs text-faint">
          {filtered.length} of {ds3.conflicts.length} conflicts
        </p>
      </div>

      {groups.map(({ severity, conflicts }) => (
        <section key={severity} aria-labelledby={`severity-${severity}-heading`}>
          {/* Severity header with its count (mockup .lgd): the count shows
              "n shown" while a search is active. */}
          <h2 id={`severity-${severity}-heading`} className="text-sm font-semibold uppercase tracking-wider text-gold">
            {severity}{" "}
            <span className="ml-1 font-normal text-faint tabular-nums">
              {conflicts.length}
              {searching ? " shown" : ""}
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-faint">{ds3.meta.severities[severity]}</p>
          <ul className="mt-2 space-y-2.5">
            {conflicts.map((c) => (
              <ConflictEntry
                key={c.id}
                conflict={c}
                open={openId === c.id}
                onToggle={() => setOpenId(openId === c.id ? null : c.id)}
                onGoToStep={onGoToStep}
                onGoToQuest={onGoToQuest}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
