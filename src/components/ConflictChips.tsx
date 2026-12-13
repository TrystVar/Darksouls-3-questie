/**
 * Severity chips for a list of conflict ids, with the inline expandable detail
 * panel (spec §8): opens in place on the card — no modal, no drawer — so the
 * player keeps their scroll position. Shared by StepCard, QuestDetail and the
 * Endings page.
 */
import { useState } from "react";

import { severityGlyph } from "./severities";
import { status } from "../lib/store";
import type { Conflict } from "../lib/model";

export function resolveConflicts(conflictIds?: string[]): Conflict[] {
  return (conflictIds ?? [])
    .map((cid) => status.idx.conflictById.get(cid))
    .filter((c): c is Conflict => !!c);
}

export function ConflictChips({ conflictIds }: { conflictIds?: string[] }) {
  const [show, setShow] = useState(false);
  const conflicts = resolveConflicts(conflictIds);
  if (conflicts.length === 0) return null;

  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-1.5">
        {conflicts.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-expanded={show}
            aria-controls={c.id}
            className={`chip chip-${c.severity}`}
            onClick={() => setShow((v) => !v)}
          >
            <span aria-hidden="true">{severityGlyph(c.severity)}</span> {c.title}
          </button>
        ))}
      </div>
      {show && (
        <div className="mt-1.5 space-y-3 rounded-lg border border-hairline bg-paper2/60 p-2.5 text-xs">
          {conflicts.map((c) => (
            <div key={c.id} id={c.id}>
              <p className="font-semibold">
                <span className={`chip chip-${c.severity} mr-1.5`}>
                  <span aria-hidden="true">{severityGlyph(c.severity)}</span> {c.severity}
                </span>
                {c.title}
              </p>
              <p className="mt-1">{c.description}</p>
              <p className="mt-1">
                <span className="font-medium">Resolution:</span> {c.resolution}
              </p>
              {c.affects.length > 0 && (
                <p className="mt-1 text-faint">
                  Affects:{" "}
                  {c.affects
                    .map((qid) => status.idx.questById.get(qid)?.title ?? qid)
                    .join(", ")}
                </p>
              )}
              {c.confidence && (
                <p className="mt-1 text-faint">Unverified detail (confidence: {c.confidence}).</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
