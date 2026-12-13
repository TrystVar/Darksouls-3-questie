/**
 * StepCard (spec §5–§8): the card every step renders as, on the timeline and in
 * the quest log. Shows the type icon/label, text, badges, checkbox or counter,
 * and inline expandable panels for deadlines and conflicts — no modals or
 * drawers, so the player keeps their scroll position.
 */
import { useState } from "react";

import { TYPE_LABELS, TypeIcon } from "./icons";
import { RouteSelector } from "./RouteSelector";
import type { Step } from "../lib/model";
import { status, useProgress, useStore } from "../lib/store";
import { useStepActions } from "./StepActions";

const SEVERITY_GLYPH: Record<string, string> = {
  fatal: "☠",
  missable: "⌛",
  exclusive: "⇄",
  warning: "⚠",
};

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

export function StepCard({ step, selected = false }: { step: Step; selected?: boolean }) {
  const progress = useProgress();
  const store = useStore();
  const { toggleStep } = useStepActions();
  const [showDeadline, setShowDeadline] = useState(false);
  const [showConflicts, setShowConflicts] = useState(false);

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
  const conflicts = (step.conflicts ?? [])
    .map((cid) => status.idx.conflictById.get(cid))
    .filter((c) => !!c);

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

  return (
    <article
      id={`step-${step.id}`}
      aria-label={stepName(step)}
      className={`card relative p-3 transition-opacity ${dim ? "opacity-50" : ""} ${isBoss ? "border-2 py-4" : ""}`}
      style={selected ? { borderColor: "var(--ember)", boxShadow: "0 0 0 1px var(--ember)" } : undefined}
    >
      <div className="flex items-start gap-3">
        {/* type icon, doubling as the timeline node */}
        <span
          aria-hidden="true"
          className={`mt-0.5 inline-flex shrink-0 items-center justify-center rounded-full border ${isBoss ? "h-11 w-11" : "h-9 w-9"}`}
          style={{
            borderColor: done ? "var(--ok)" : "var(--edge)",
            color: done ? "var(--ok)" : "var(--ember)",
          }}
        >
          <TypeIcon type={step.type} className={isBoss ? "h-6 w-6" : "h-5 w-5"} />
        </span>

        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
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
              <span className="rounded border border-edge px-1.5 py-0.5 text-faint">Optional</span>
            )}
            {routeLabelOf(step) && (
              <span className="rounded border px-1.5 py-0.5" style={{ borderColor: "var(--sev-exclusive)", color: "var(--sev-exclusive)" }}>
                {routeLabelOf(step)}
              </span>
            )}
          </p>

          <p
            className={`mt-1 text-sm leading-relaxed ${isBoss ? "text-base font-medium" : ""} ${done ? "text-faint line-through" : ""}`}
          >
            {step.text}
          </p>

          {(step.reward || showUnverified) && (
            <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
              {step.reward && (
                <span className="text-muted">
                  <span aria-hidden="true">✦</span> Reward — {step.reward}
                </span>
              )}
              {showUnverified && (
                <span
                  className="rounded border border-edge px-1.5 py-0.5 text-faint"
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

          {/* deadline badges (§7) */}
          {dlStatus === "at-risk" && beforeStep && (
            <div className="mt-2">
              <button
                type="button"
                aria-expanded={showDeadline}
                className="chip chip-missable"
                onClick={() => setShowDeadline((v) => !v)}
              >
                <span aria-hidden="true">⌛</span> Do before: {stepName(beforeStep)}
              </button>
              {showDeadline && (
                <div
                  className="mt-1.5 rounded-lg p-2 text-xs"
                  style={{
                    background: "color-mix(in oklab, var(--sev-missable) 12%, transparent)",
                    border: "1px solid color-mix(in oklab, var(--sev-missable) 45%, transparent)",
                  }}
                >
                  <p>{step.deadline?.reason}</p>
                  <p className="mt-1 text-faint">Missable if “{beforeStep.text}” is completed first.</p>
                </div>
              )}
            </div>
          )}
          {dlStatus === "missed" && (
            <div className="mt-2">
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
          {conflicts.length > 0 && (
            <div className="mt-2">
              <div className="flex flex-wrap gap-1.5">
                {conflicts.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-expanded={showConflicts}
                    className={`chip chip-${c.severity}`}
                    onClick={() => setShowConflicts((v) => !v)}
                  >
                    <span aria-hidden="true">{SEVERITY_GLYPH[c.severity] ?? "●"}</span> {c.title}
                  </button>
                ))}
              </div>
              {showConflicts && (
                <div className="mt-1.5 space-y-3 rounded-lg border border-hairline bg-paper2/60 p-2.5 text-xs">
                  {conflicts.map((c) => (
                    <div key={c.id}>
                      <p className="font-semibold">
                        <span className={`chip chip-${c.severity} mr-1.5`}>
                          <span aria-hidden="true">{SEVERITY_GLYPH[c.severity] ?? "●"}</span> {c.severity}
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
          )}

          {/* locked / blocked hints (§7) */}
          {blocked.blocked && !done && (
            <p className="mt-2 text-xs" style={{ color: "var(--sev-exclusive)" }}>
              Blocked: needs{" "}
              {blocked.missing
                .map((m) => routeLabelOf(m) ?? m.id)
                .filter((l, i, arr) => arr.indexOf(l) === i)
                .join(", ")}
            </p>
          )}
          {!blocked.blocked && !done && !available && firstUnmetStep && (
            <button
              type="button"
              className="mt-2 text-xs text-faint underline underline-offset-2"
              onClick={() =>
                document
                  .getElementById(`step-${firstUnmetStep.id}`)
                  ?.scrollIntoView({ behavior: "smooth", block: "center" })
              }
            >
              Needs: {firstUnmetStep.text.length > 60 ? `${firstUnmetStep.text.slice(0, 57)}…` : firstUnmetStep.text}
            </button>
          )}

          {/* route selector on the decision step (§6) */}
          {isDecision && decisionGroup && (
            <>
              {decisionUnset && (
                <p className="mt-2 text-xs text-muted italic">
                  Route not chosen yet — pick one to reveal its steps.
                </p>
              )}
              <RouteSelector groupId={decisionGroup.id} />
            </>
          )}
        </div>

        {/* checkbox or counter */}
        <div className="shrink-0">
          {step.type === "info" ? (
            <span className="text-xs text-faint" title="Informational step — nothing to do">
              <span aria-hidden="true">✎</span>
            </span>
          ) : step.count != null ? (
            <div className="flex items-center gap-1" role="group" aria-label={`${stepName(step)} progress`}>
              <button
                type="button"
                className="tap rounded-lg border border-edge text-lg leading-none"
                aria-label="Decrease count"
                onClick={() => store.setCounter(step.id, (count ?? 0) - 1)}
              >
                −
              </button>
              <output
                aria-label={`${count} of ${step.count}`}
                className="min-w-10 text-center text-sm tabular-nums"
              >
                {count}/{step.count}
              </output>
              <button
                type="button"
                className="tap rounded-lg border border-edge text-lg leading-none"
                aria-label="Increase count"
                onClick={() => store.setCounter(step.id, (count ?? 0) + 1)}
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
              className="tap rounded-lg border-2"
              style={{
                borderColor: done ? "var(--ok)" : "var(--edge2)",
                background: done ? "color-mix(in oklab, var(--ok) 25%, transparent)" : "transparent",
                color: done ? "var(--ok)" : "var(--muted)",
                fontSize: isBoss ? "1.35rem" : "1.1rem",
              }}
              onClick={() => toggleStep(step)}
            >
              <span aria-hidden="true">{done ? "✓" : ""}</span>
              <span className="sr-only">{done ? "completed" : "not completed"}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
