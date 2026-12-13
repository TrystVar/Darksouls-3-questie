/**
 * Shared step actions. Every checkbox in the app routes through `toggleStep`,
 * which implements the spec §7 deadline guard: ticking a step that is the
 * `before` target of incomplete deadline steps first asks for confirmation,
 * listing those steps and why they would be locked out.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { CompletionVfx, type Celebration } from "./CompletionVfx";
import { ConfirmDialog } from "./ConfirmDialog";
import type { Step } from "../lib/model";
import { status, useProgress, useStore } from "../lib/store";

/** How long the completion VFX stays on screen (ms). */
const VFX_MS = 1500;

export interface PendingDeadline {
  /** step id waiting to be completed */
  stepId: string;
  /** incomplete deadline steps that would be locked out */
  affected: Step[];
}

interface StepActionsApi {
  /** Toggle completion, showing the deadline dialog when needed. */
  toggleStep: (step: Step) => void;
  /** Fire the completion VFX for a step finished some other way (counters). */
  celebrate: (step: Step) => void;
  /** Detail timeline only: make `step` the chain's next step, asking first
   * because it rewrites every other tick in that chain. */
  setStage: (step: Step) => void;
}

const StepActionsContext = createContext<StepActionsApi | null>(null);

export function useStepActions(): StepActionsApi {
  const api = useContext(StepActionsContext);
  if (!api) throw new Error("useStepActions must be used inside <StepActionsProvider>");
  return api;
}

/** Short label for the step being completed (mirrors StepCard.stepName). */
function shortName(step: Step): string {
  if (step.boss?.name) return step.boss.name;
  return step.text.length > 48 ? `${step.text.slice(0, 45)}…` : step.text;
}

export function StepActionsProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  const progress = useProgress();
  const [pending, setPending] = useState<PendingDeadline | null>(null);
  const [pendingStage, setPendingStage] = useState<Step | null>(null);

  // One burst at a time; a new completion replaces the running one.
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const celebrationSeq = useRef(0);
  const celebrate = useCallback((step: Step) => {
    setCelebration({ id: ++celebrationSeq.current, step });
  }, []);

  useEffect(() => {
    if (!celebration) return;
    const timer = setTimeout(() => setCelebration(null), VFX_MS);
    return () => clearTimeout(timer);
  }, [celebration]);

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
        celebrate(step);
      },
      celebrate,
      setStage(step) {
        setPendingStage(step);
      },
    }),
    [store, progress, celebrate],
  );

  const pendingStep = pending ? status.idx.stepById.get(pending.stepId) : undefined;

  // What jumping the chain to `pendingStage` would rewrite, for the dialog body.
  const stageInfo = pendingStage
    ? (() => {
        const chain = status.idx.stepsByQuest.get(pendingStage.quest) ?? [];
        const earlier = chain.filter((s) => s.order < pendingStage.order).length;
        return {
          step: pendingStage,
          quest: status.idx.questById.get(pendingStage.quest),
          earlier,
          later: chain.length - earlier,
        };
      })()
    : null;

  return (
    <StepActionsContext.Provider value={api}>
      {children}
      <CompletionVfx event={celebration} />
      <ConfirmDialog
        open={!!pending && !!pendingStep}
        title="Completing this may lock you out of…"
        confirmLabel="Complete anyway"
        cancelLabel="Cancel"
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) {
            store.setDone(pending.stepId, true);
            if (pendingStep) celebrate(pendingStep);
          }
          setPending(null);
        }}
      >
        {pendingStep && (
          <>
            <p>
              <strong>{shortName(pendingStep)}</strong> — {pending?.affected.length}{" "}
              {pending?.affected.length === 1 ? "step ends" : "steps end"} when it is completed:
            </p>
            <ul className="mt-2 space-y-2">
              {pending?.affected.map((s) => (
                <li key={s.id} className="flex items-start gap-2">
                  <span aria-hidden="true" style={{ color: "var(--sev-missable)" }}>
                    ⌛
                  </span>
                  <span>
                    {s.text}
                    {s.deadline?.reason && (
                      <small className="block italic text-faint">{s.deadline.reason}</small>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </ConfirmDialog>

      {/* Detail timeline "set progress here": rewrites the whole chain, so the
          dialog lists exactly what is marked done and what is cleared. */}
      <ConfirmDialog
        open={!!stageInfo}
        title="Reset this chain to this step?"
        confirmLabel="Set progress here"
        cancelLabel="Keep progress"
        tone="danger"
        onCancel={() => setPendingStage(null)}
        onConfirm={() => {
          if (pendingStage) store.setStage(pendingStage.id);
          setPendingStage(null);
        }}
      >
        {stageInfo && (
          <>
            <p>
              <strong>{stageInfo.quest?.title ?? stageInfo.step.quest}</strong> — jump to{" "}
              <strong>{shortName(stageInfo.step)}</strong>:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                {stageInfo.earlier} {stageInfo.earlier === 1 ? "step" : "steps"} before it will be
                marked done.
              </li>
              <li>
                {stageInfo.later} {stageInfo.later === 1 ? "step" : "steps"} from here on will be
                cleared.
              </li>
            </ul>
            <p className="mt-2 text-xs text-faint">Route choices and settings are kept.</p>
          </>
        )}
      </ConfirmDialog>
    </StepActionsContext.Provider>
  );
}
