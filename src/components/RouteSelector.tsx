/**
 * Route selector (spec §6). A segmented control of the group's options, shown on
 * the group's decision step (and later in Settings). Switching away from a
 * route that already has completed steps asks for confirmation first, and the
 * dialog also surfaces the conflicts tagged on the relevant steps.
 */
import { useMemo, useState } from "react";

import { ConfirmDialog } from "./ConfirmDialog";
import type { Conflict, Step } from "../lib/model";
import { status, useProgress, useStore } from "../lib/store";

interface RouteSelectorProps {
  groupId: string;
  /** Heading above the control; defaults to the group label. */
  heading?: string;
}

interface PendingSwitch {
  groupId: string;
  optionId: string;
  /** completed steps on the previously selected option */
  completed: Step[];
  /** conflicts tagged on steps of either relevant option */
  conflicts: Conflict[];
}

function conflictsOnOption(groupId: string, optionId: string, otherId: string | undefined): Conflict[] {
  const ids = new Set<string>();
  for (const step of status.idx.stepsSorted) {
    const group = step.route ? status.idx.routeToGroup.get(step.route) : undefined;
    if (group !== groupId) continue;
    if (step.route !== optionId && step.route !== otherId) continue;
    for (const cid of step.conflicts ?? []) ids.add(cid);
  }
  return [...ids]
    .map((cid) => status.idx.conflictById.get(cid))
    .filter((c): c is Conflict => !!c);
}

export function RouteSelector({ groupId, heading }: RouteSelectorProps) {
  const store = useStore();
  const progress = useProgress();
  const [pending, setPending] = useState<PendingSwitch | null>(null);
  const group = status.idx.routeGroupById.get(groupId);
  const current = status.effectiveRoute(groupId, progress);

  const options = group?.options ?? [];

  const pick = (optionId: string) => {
    if (!group || optionId === current) return;
    const completed = status.routeSwitchConflicts(groupId, optionId, progress);
    const conflicts = conflictsOnOption(groupId, optionId, current);
    if (completed.length === 0) {
      store.setRoute(groupId, optionId);
      return;
    }
    setPending({ groupId, optionId, completed, conflicts });
  };

  const pendingOptionLabel = useMemo(
    () => pending && group?.options.find((o) => o.id === pending.optionId)?.label,
    [pending, group],
  );

  if (!group) return null;

  return (
    <div className="mt-2 rounded-lg border border-edge bg-paper2/60 p-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-faint">
        {heading ?? group.label}
      </p>
      <div role="radiogroup" aria-label={group.label} className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = option.id === current;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              className="tap rounded-lg px-3 text-sm font-medium"
              style={
                selected
                  ? {
                      background: "color-mix(in oklab, var(--ember) 26%, transparent)",
                      border: "1px solid var(--ember)",
                      color: "var(--ink)",
                    }
                  : { background: "transparent", border: "1px solid var(--edge)", color: "var(--muted)" }
              }
              onClick={() => pick(option.id)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {group.exclusive && options.length > 1 && (
        <p className="mt-2 text-xs text-faint">These options exclude each other.</p>
      )}

      <ConfirmDialog
        open={!!pending}
        title={`Switch to “${pendingOptionLabel}”?`}
        tone="danger"
        confirmLabel="Switch route"
        cancelLabel="Keep current route"
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) store.setRoute(pending.groupId, pending.optionId);
          setPending(null);
        }}
      >
        <p>You already completed steps on the other route:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {pending?.completed.map((s) => <li key={s.id}>{s.text}</li>)}
        </ul>
        {pending?.conflicts.length ? (
          <>
            <p className="mt-3 font-medium">Conflicts for this choice:</p>
            <ul className="mt-1 list-disc space-y-2 pl-5">
              {pending.conflicts.map((c) => (
                <li key={c.id}>
                  <span className="font-semibold">{c.title}.</span> {c.description}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
