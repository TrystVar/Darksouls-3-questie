/**
 * Route selector (spec §6, mockup-d-dialogs). A segmented radiogroup of the
 * group's options, shown on the group's decision step, in Settings and on the
 * Endings page. Arrow keys move between options (radiogroup contract), a
 * "Not chosen" option (mockup-d-settings / mockup-d-endings) reverts the group,
 * and switching away from an already-selected option asks for confirmation —
 * listing the completed steps that hide when you switch, plus the conflicts
 * tagged on the relevant steps.
 */
import { useMemo, useRef, useState } from "react";

import { ConfirmDialog } from "./ConfirmDialog";
import type { Conflict, Step } from "../lib/model";
import { status, useProgress, useStore } from "../lib/store";

interface RouteSelectorProps {
  groupId: string;
  /** Heading above the control; defaults to the group label. */
  heading?: string;
  /** Offer a "Not chosen" option that reverts the group (Settings, Endings). */
  allowNone?: boolean;
}

interface PendingSwitch {
  groupId: string;
  optionId: string;
  /** label of the option currently in effect */
  fromLabel: string | undefined;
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

export function RouteSelector({ groupId, heading, allowNone = false }: RouteSelectorProps) {
  const store = useStore();
  const progress = useProgress();
  const [pending, setPending] = useState<PendingSwitch | null>(null);
  const radioRef = useRef<HTMLDivElement>(null);
  const group = status.idx.routeGroupById.get(groupId);
  const current = status.effectiveRoute(groupId, progress);

  const options = group?.options ?? [];

  const pick = (optionId: string) => {
    if (!group || optionId === current) return;
    const completed = status.routeSwitchConflicts(groupId, optionId, progress);
    const conflicts = conflictsOnOption(groupId, optionId, current);
    // First-time choice: apply directly. Switching away from an option that
    // is already in effect confirms first (mockup-d-settings).
    if (current === undefined) {
      store.setRoute(groupId, optionId);
      return;
    }
    setPending({
      groupId,
      optionId,
      fromLabel: options.find((o) => o.id === current)?.label,
      completed,
      conflicts,
    });
  };

  const pendingOptionLabel = useMemo(
    () => pending && group?.options.find((o) => o.id === pending.optionId)?.label,
    [pending, group],
  );

  /** Arrow keys switch options (radiogroup contract, mockup-d-dialogs). */
  const onRadioKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowDown" && e.key !== "ArrowLeft" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const container = radioRef.current;
    if (!container) return;
    const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
    if (buttons.length === 0) return;
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
    const next = buttons[(i + dir + buttons.length) % buttons.length];
    if (!next) return;
    next.focus();
    next.click();
  };

  if (!group) return null;

  const noneSelected = current === undefined;
  const optionStyle = (selected: boolean) =>
    selected
      ? {
          background: "color-mix(in oklab, var(--ember) 26%, transparent)",
          border: "1px solid var(--ember)",
          color: "var(--ink)",
        }
      : { background: "transparent", border: "1px solid var(--edge)", color: "var(--muted)" };

  return (
    <div className="mt-2 rounded-lg border border-edge bg-paper2/60 p-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-faint">
        {heading ?? group.label}
      </p>
      <div
        ref={radioRef}
        role="radiogroup"
        aria-label={group.label}
        className="mt-2 flex flex-wrap gap-2"
        onKeyDown={onRadioKeyDown}
      >
        {allowNone && (
          <button
            type="button"
            role="radio"
            aria-checked={noneSelected}
            className="tap act inline-flex items-center gap-1.5 rounded-lg px-3 text-sm font-medium italic"
            style={optionStyle(noneSelected)}
            onClick={() => store.clearRoute(groupId)}
          >
            <span aria-hidden="true" className="tick text-xs" data-done={noneSelected}>
              ✓
            </span>
            Not chosen
          </button>
        )}
        {options.map((option) => {
          const selected = option.id === current;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              className="tap act inline-flex items-center gap-1.5 rounded-lg px-3 text-sm font-medium"
              style={optionStyle(selected)}
              onClick={() => pick(option.id)}
            >
              {/* The chosen option carries a tick as well as its fill, so the
                  state is not color-only. */}
              <span
                aria-hidden="true"
                className="tick text-xs"
                data-done={selected}
              >
                ✓
              </span>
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
        title={`Switch ${group.label}?`}
        confirmLabel={`Switch to “${pendingOptionLabel}”`}
        cancelLabel={pending?.fromLabel ? `Keep ${pending.fromLabel}` : "Keep current route"}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) store.setRoute(pending.groupId, pending.optionId);
          setPending(null);
        }}
      >
        {pending && pending.completed.length > 0 ? (
          <>
            <p>You have completed steps on {pending.fromLabel} that hide when you switch:</p>
            <ul className="mt-2 space-y-1">
              {pending.completed.map((s) => (
                <li key={s.id}>
                  {s.text}{" "}
                  <span className="text-faint">
                    — completed, hides with {pending.fromLabel}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>You already chose a different option for this route. Switch anyway?</p>
        )}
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
