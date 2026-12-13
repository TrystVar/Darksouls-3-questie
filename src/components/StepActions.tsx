/**
 * Shared step actions. Every checkbox in the app routes through `toggleStep`,
 * which implements the spec §7 deadline guard: ticking a step that is the
 * `before` target of incomplete deadline steps first asks for confirmation,
 * listing those steps and why they would be locked out.
 */
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { ConfirmDialog } from "./ConfirmDialog";
import type { Step } from "../lib/model";
import { status, useProgress, useStore } from "../lib/store";

export interface PendingDeadline {
  /** step id waiting to be completed */
  stepId: string;
  /** incomplete deadline steps that would be locked out */
  affected: Step[];
}

interface StepActionsApi {
  /** Toggle completion, showing the deadline dialog when needed. */
  toggleStep: (step: Step) => void;
}

const StepActionsContext = createContext<StepActionsApi | null>(null);

export function useStepActions(): StepActionsApi {
  const api = useContext(StepActionsContext);
  if (!api) throw new Error("useStepActions must be used inside <StepActionsProvider>");
  return api;
}

function describeStep(step: Step): string {
  const before = step.deadline ? status.idx.stepById.get(step.deadline.before) : undefined;
  const where = before ? ` — do before “${before?.text ?? before?.id}”` : "";
  return `${step.text}${where}${step.deadline ? `: ${step.deadline.reason}` : ""}`;
}

export function StepActionsProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  const progress = useProgress();
  const [pending, setPending] = useState<PendingDeadline | null>(null);

  const api = useMemo<StepActionsApi>(
    () => ({
      toggleStep(step) {
        if (step.type === "info") return; // informational: no checkbox
        const done = step.count != null
          ? (progress.counters[step.id] ?? 0) >= step.count
          : !!progress.done[step.id];
        if (done) {
          store.setDone(step.id, false);
          return;
        }
        const affected = status.deadlineConflictsFor(step.id, progress);
        if (affected.length > 0) {
          setPending({ stepId: step.id, affected });
          return;
        }
        store.setDone(step.id, true);
      },
    }),
    [store, progress],
  );

  const pendingStep = pending ? status.idx.stepById.get(pending.stepId) : undefined;

  return (
    <StepActionsContext.Provider value={api}>
      {children}
      <ConfirmDialog
        open={!!pending && !!pendingStep}
        title="Complete this step?"
        tone="danger"
        confirmLabel="Complete anyway"
        cancelLabel="Go back"
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) store.setDone(pending.stepId, true);
          setPending(null);
        }}
      >
        {pendingStep && (
          <>
            <p>
              Completing <strong>“{pendingStep.text}”</strong> may lock you out of:
            </p>
            <ul className="mt-2 list-disc space-y-2 pl-5">
              {pending?.affected.map((s) => <li key={s.id}>{describeStep(s)}</li>)}
            </ul>
          </>
        )}
      </ConfirmDialog>
    </StepActionsContext.Provider>
  );
}
