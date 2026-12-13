/**
 * Severity chips for a list of conflict ids, with the inline expandable detail
 * panel (spec §8): opens in place on the card — no modal, no drawer — so the
 * player keeps their scroll position. Each chip shows the conflict's severity
 * word (mockup-d-stepcard) and owns the panel that opens beneath it. Shared by
 * StepCard, QuestDetail and the Endings page.
 */
import { useId, useState } from "react";

import { Collapse } from "./motion";
import { severityGlyph } from "./severities";
import { status } from "../lib/store";
import type { Conflict } from "../lib/model";

export function resolveConflicts(conflictIds?: string[]): Conflict[] {
  return (conflictIds ?? [])
    .map((cid) => status.idx.conflictById.get(cid))
    .filter((c): c is Conflict => !!c);
}

export function ConflictChips({ conflictIds }: { conflictIds?: string[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  // The same conflict appears on several cards at once, so panel ids need a
  // per-instance prefix for aria-controls to resolve to this card's panel.
  const uid = useId();
  const conflicts = resolveConflicts(conflictIds);
  if (conflicts.length === 0) return null;

  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-1.5">
        {conflicts.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-expanded={openId === c.id}
            aria-controls={`${uid}-conflict-panel-${c.id}`}
            className={`chip chip-${c.severity} act`}
            onClick={() => setOpenId(openId === c.id ? null : c.id)}
          >
            <span aria-hidden="true">{severityGlyph(c.severity)}</span> {c.severity}
          </button>
        ))}
      </div>
      {/* One panel per chip, expanded in place; Collapse animates it open and
          shut so the card never jumps. */}
      {conflicts.map((open) => (
        <Collapse key={open.id} id={`${uid}-conflict-panel-${open.id}`} open={openId === open.id}>
          {/* The gap lives inside the collapse: a shut panel must not leave a
              margin behind on the card. */}
          <div className="mt-1.5 rounded-lg border border-hairline bg-paper2/60 p-2.5 text-xs">
            <p className="font-semibold">
              <span className={`chip chip-${open.severity} mr-1.5`}>
                <span aria-hidden="true">{severityGlyph(open.severity)}</span> {open.severity}
              </span>
              {open.title}
            </p>
            <p className="mt-1">{open.description}</p>
            <p className="mt-1">
              <span className="font-medium">Resolution:</span> {open.resolution}
            </p>
            {open.affects.length > 0 && (
              <p className="mt-1 text-faint">
                Affects:{" "}
                {open.affects
                  .map((qid) => status.idx.questById.get(qid)?.title ?? qid)
                  .join(", ")}
              </p>
            )}
            {open.confidence && (
              <p className="mt-1 text-faint">Unverified detail (confidence: {open.confidence}).</p>
            )}
          </div>
        </Collapse>
      ))}
    </div>
  );
}
