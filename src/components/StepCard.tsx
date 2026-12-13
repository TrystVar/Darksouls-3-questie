/**
 * StepCard (spec §5–§8): the card every step renders as, on the timeline and in
 * the quest log. Shows the type icon/label, text, badges, checkbox or counter,
 * and inline expandable panels for deadlines and conflicts — no modals or
 * drawers, so the player keeps their scroll position.
 */
import { TYPE_LABELS, TypeIcon } from "./icons";
import { ConflictChips } from "./ConflictChips";
import { RouteSelector } from "./RouteSelector";
import { useJustCompleted } from "./motion";
import type { Step } from "../lib/model";
import { status, useProgress, useStore } from "../lib/store";
import { useStepActions } from "./StepActions";

/** Short label for a step, used in badges and dialogs: boss name or text. */
export function stepName(step: Step): string {
  if (step.boss?.name) return step.boss.name;
  return step.text.length > 48 ? `${step.text.slice(0, 45)}…` : step.text;
}

function routeLabelOf(step: Step): string | undefined {
  if (!step.route) return undefined;
  const groupId = status.idx.routeToGroup.get(step.route);
  const group = groupId ? status.idx.routeGroupById.get(groupId) : undefined;
  return group?.options.find((o) => o.id === step.route)?.label ?? step.route;
}

export function StepCard({
  step,
  selected = false,
  showStageJump = false,
}: {
  step: Step;
  selected?: boolean;
  /** Detail timeline only: show the "set this chain's progress here" button. */
  showStageJump?: boolean;
}) {
  const progress = useProgress();
  const store = useStore();
  const { toggleStep, celebrate, setStage } = useStepActions();

  const done = status.isDone(step, progress);
  const blocked = status.blockedInfo(step, progress);
  const available = status.isAvailable(step, progress);
  const dlStatus = status.deadlineStatus(step, progress);
  const beforeStep = step.deadline ? status.idx.stepById.get(step.deadline.before) : undefined;
  const character = step.character ? status.idx.characterById.get(step.character) : undefined;
  const quest = status.idx.questById.get(step.quest);
  const decisionGroup = status.idx.routeGroupById
    ? [...status.idx.routeGroupById.values()].find((g) => g.decision_step === step.id)
    : undefined;

  const firstUnmet = (step.requires ?? []).find((reqId) => {
    const req = status.idx.stepById.get(reqId);
    return req ? !status.isDone(req, progress) : true;
  });
  const firstUnmetStep = firstUnmet ? status.idx.stepById.get(firstUnmet) : undefined;

  const showUnverified = progress.settings.showUnverified && step.confidence;
  const isBoss = step.type === "boss";
  const count = step.count != null ? (progress.counters[step.id] ?? 0) : undefined;
  const isDecision = !!decisionGroup;
  const decisionUnset = isDecision && decisionGroup
    ? status.effectiveRoute(decisionGroup.id, progress) === undefined
    : false;

  const dim = !done && !available;
  const flash = useJustCompleted(done);
  // Counters clamp in the store; aria-disabled (not `disabled`) keeps keyboard
  // focus on the button the user is pressing when it hits the bound.
  const atMin = (count ?? 0) <= 0;
  const atMax = step.count != null && (count ?? 0) >= step.count;
  const boundClass = "opacity-40";

  return (
    <article
      id={`step-${step.id}`}
      aria-label={stepName(step)}
      className={`card card-hover relative p-3 ${dim ? "opacity-50" : ""} ${isBoss ? "border-2 py-4" : ""} ${flash ? "done-flash" : ""}`}
      style={{
        ...(selected ? { borderColor: "var(--ember)", boxShadow: "0 0 0 1px var(--ember)" } : undefined),
        ...(isBoss ? { borderColor: "var(--edge2)" } : undefined),
      }}
    >
      {/* 44px action column first (mockup-d-stepcard): the checkbox sits on the
          left edge so a right thumb can reach it one-handed. */}
      <div className="flex items-start gap-4">
        <div className="shrink-0">
          {step.type === "info" ? (
            <span className="text-xs text-faint" title="Informational step — nothing to do">
              <span aria-hidden="true">✎</span>
            </span>
          ) : step.count != null ? (
            <div className="flex items-center gap-1" role="group" aria-label={`${stepName(step)} progress`}>
              <button
                type="button"
                className={`tap act rounded-lg border border-edge text-lg leading-none ${atMin ? boundClass : ""}`}
                aria-label="Decrease count"
                aria-disabled={atMin || undefined}
                onClick={() => {
                  if (atMin) return;
                  store.setCounter(step.id, (count ?? 0) - 1);
                }}
              >
                −
              </button>
              <output
                aria-label={`${count} of ${step.count}`}
                className="min-w-10 text-center text-sm tabular-nums"
              >
                {/* Remounted on every change so the value pops once. */}
                <span key={count} className="num-pop">
                  {count}/{step.count}
                </span>
              </output>
              <button
                type="button"
                className={`tap act rounded-lg border border-edge text-lg leading-none ${atMax ? boundClass : ""}`}
                aria-label="Increase count"
                aria-disabled={atMax || undefined}
                onClick={() => {
                  if (atMax) return;
                  const next = (count ?? 0) + 1;
                  store.setCounter(step.id, next);
                  // Hitting the target is a completion like any other.
                  if (step.count != null && next >= step.count) celebrate(step);
                }}
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              role="checkbox"
              aria-checked={done}
              aria-label={done ? `Mark “${stepName(step)}” as not done` : `Complete “${stepName(step)}”`}
              className="tap check-act rounded-full border-2"
              style={{
                width: 44,
                height: 44,
                borderColor: done
                  ? "var(--vfx-gold)"
                  : isBoss
                    ? "var(--gold)"
                    : "var(--ember)",
                borderStyle: dim ? "dashed" : "solid",
                background: done
                  ? "color-mix(in oklab, var(--vfx-gold) 28%, transparent)"
                  : "transparent",
                color: done
                  ? "var(--vfx-gold)"
                  : isBoss
                    ? "var(--gold)"
                    : "var(--ember)",
                boxShadow: done
                  ? "0 0 12px color-mix(in oklab, var(--vfx-gold) 45%, transparent)"
                  : undefined,
                fontSize: isBoss ? "1.35rem" : "1.1rem",
              }}
              onClick={() => toggleStep(step)}
            >
              <span aria-hidden="true" className="tick" data-done={done}>
                ✓
              </span>
              <span className="sr-only">{done ? "completed" : "not completed"}</span>
            </button>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span
              aria-hidden="true"
              style={{ color: isBoss ? "var(--gold)" : "var(--ember)" }}
              className="inline-flex items-center"
            >
              <TypeIcon type={step.type} className="h-4 w-4" />
            </span>
            <span className="font-semibold uppercase tracking-wider text-faint">
              {TYPE_LABELS[step.type] ?? step.type}
            </span>
            {isBoss && step.boss?.name && (
              <span className="text-sm font-semibold">{step.boss.name}</span>
            )}
            {character && <span className="text-muted">{character.name}</span>}
            {quest && !character && quest.category !== "main" && (
              <span className="text-muted">{quest.title}</span>
            )}
            {step.optional && (
              <span className="rounded border px-1.5 py-0.5" style={{ borderColor: "var(--gold)", color: "var(--gold)" }}>
                Optional
              </span>
            )}
            {routeLabelOf(step) && (
              <span className="rounded border px-1.5 py-0.5" style={{ borderColor: "var(--ember)", color: "var(--ember)" }}>
                {routeLabelOf(step)}
              </span>
            )}
          </p>

          <p
            className={`mt-1 text-sm leading-relaxed ${isBoss ? "text-base font-medium" : ""} ${done ? "text-faint" : ""}`}
          >
            {/* Inline wrapper: the strike line hugs the words and draws
                across them when the step is ticked. */}
            <span className="strike" data-done={done}>
              {step.text}
            </span>
          </p>

          {(step.reward || showUnverified) && (
            <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
              {step.reward && (
                <span className="rounded border px-1.5 py-0.5" style={{ borderColor: "var(--ok)", color: "var(--ok)" }}>
                  <span aria-hidden="true">✦</span> Reward — {step.reward}
                </span>
              )}
              {showUnverified && (
                <span
                  className="rounded border px-1.5 py-0.5"
                  style={{ borderColor: "var(--sev-missable)", color: "var(--sev-missable)", borderStyle: "dashed" }}
                  title={`This detail is not fully verified (confidence: ${step.confidence}).`}
                >
                  Unverified detail
                </span>
              )}
            </p>
          )}

          {step.warning && (
            <p className="mt-1.5 text-xs" style={{ color: "var(--sev-warning)" }}>
              <span aria-hidden="true">⚠</span> {step.warning}
            </p>
          )}

          {/* deadline badges (§7): the at-risk line is always visible, with the
              reason inline (mockup-d-stepcard). */}
          {dlStatus === "at-risk" && beforeStep && (
            <p className="mt-2">
              <span className="chip chip-missable">
                <span aria-hidden="true">⌛</span> Do before: {stepName(beforeStep)}
              </span>{" "}
              <span className="text-xs" style={{ color: "var(--sev-missable)" }}>
                {step.deadline?.reason}
              </span>
            </p>
          )}
          {dlStatus === "missed" && (
            <div className="mt-2" role="alert">
              <span className="chip chip-fatal">
                <span aria-hidden="true">✖</span> Missed — {step.deadline?.reason}
              </span>
              <div
                className="mt-1.5 rounded-lg p-2 text-xs"
                style={{
                  background: "color-mix(in oklab, var(--sev-fatal) 10%, transparent)",
                  border: "1px solid var(--sev-fatal)",
                }}
              >
                You completed “{beforeStep?.text}” before this step. You can still try, but it may be too late.
              </div>
            </div>
          )}

          {/* conflict chips → inline expandable panel (§8) */}
          <ConflictChips conflictIds={step.conflicts} />

          {/* locked / blocked hints (§7) */}
          {blocked.blocked && !done && (
            <p className="mt-2 text-xs" style={{ color: "var(--sev-exclusive)" }}>
              Blocked — needs{" "}
              {blocked.missing
                .map((m) => routeLabelOf(m) ?? m.id)
                .filter((l, i, arr) => arr.indexOf(l) === i)
                .join(", ")}
              {blocked.missing.some((m) => m.route) && (
                <> — its requirements hide with the unselected route.</>
              )}
            </p>
          )}
          {!blocked.blocked && !done && !available && firstUnmetStep && (
            <button
              type="button"
              className="act mt-2 text-xs text-faint underline underline-offset-2"
              onClick={() =>
                document
                  .getElementById(`step-${firstUnmetStep.id}`)
                  ?.scrollIntoView({ behavior: "smooth", block: "center" })
              }
            >
              Needs: {firstUnmetStep.text.length > 60 ? `${firstUnmetStep.text.slice(0, 57)}…` : firstUnmetStep.text}
            </button>
          )}

          {/* route selector on the decision step (§6); the placeholder is a
              dashed, aria-disabled box with an explanatory label
              (mockup-d-dialogs). */}
          {isDecision && decisionGroup && (
            <>
              {decisionUnset && (
                <p
                  aria-disabled="true"
                  className="mt-2 inline-block rounded-lg border border-dashed px-2.5 py-1.5 text-xs text-muted italic"
                  style={{ borderColor: "var(--edge)" }}
                >
                  Route not chosen yet — pick one to reveal its steps.
                </p>
              )}
              <RouteSelector groupId={decisionGroup.id} />
            </>
          )}
        </div>

        {/* Detail timeline: jump this step's chain to here (asks first, it
            rewrites the whole chain's ticks). */}
        {showStageJump && (
          <button
            type="button"
            className="mini-act act shrink-0 rounded-lg border border-edge px-1.5 py-1 text-xs text-muted"
            aria-label={`Set progress to this step in “${quest?.title ?? step.quest}”`}
            title={`Set “${quest?.title ?? step.quest}” progress to this step`}
            onClick={() => setStage(step)}
          >
            <span aria-hidden="true">⟲</span>
          </button>
        )}
      </div>
    </article>
  );
}
