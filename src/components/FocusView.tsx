/**
 * Focus view (docs/mockups/mockup-d-focus.html): the home page shows one area
 * at a time — chapter dots, a chapter header, a single "hero" objective card,
 * and an "Also Open" rail with the area's other available objectives. The
 * classic full timeline stays available as the "Detail" view (routes/index.tsx).
 */
import { useEffect, useMemo, useState } from "react";

import { ConflictChips } from "./ConflictChips";
import { RouteSelector } from "./RouteSelector";
import { stepName } from "./StepCard";
import { TYPE_LABELS, TypeIcon } from "./icons";
import type { Step } from "../lib/model";
import { status, useProgress, useStore } from "../lib/store";
import { useStepActions } from "./StepActions";

/** Truncate long step text for the "Also Open" pills (as in the mockup). */
function shortText(t: string, max = 72): string {
  return t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, "") + "…" : t;
}

export function FocusView({
  focusStepId,
  chapterId,
}: {
  focusStepId?: string;
  /** Pin the displayed area (used by tests and future deep links). */
  chapterId?: string;
}) {
  const progress = useProgress();

  // Chapters with at least one route/filter-visible step (DLC chapters drop
  // out while "Include DLC" is off, as on the detail timeline).
  const chapters = useMemo(
    () =>
      status.idx.chaptersSorted.filter((c) =>
        (status.idx.stepsByChapter.get(c.id) ?? []).some(
          (s) => status.isRouteVisible(s, progress) && status.isFilterVisible(s, progress),
        ),
      ),
    [progress],
  );

  // The furthest unlocked chapter: the first one with an incomplete
  // non-optional step ("You are here"). Falls back to the last chapter when
  // everything is done.
  const currentIdx = useMemo(() => {
    const id = status.currentChapterId(progress);
    const i = id ? chapters.findIndex((c) => c.id === id) : -1;
    return i === -1 ? chapters.length - 1 : i;
  }, [progress, chapters]);

  // Displayed chapter: follows progress unless the user pins another area via
  // the dots, a Travel button, or the chapterId prop.
  const [pinned, setPinned] = useState<number | null>(() => {
    if (!chapterId) return null;
    const i = chapters.findIndex((c) => c.id === chapterId);
    return i === -1 ? null : i;
  });
  const [heroId, setHeroId] = useState<string | null>(focusStepId ?? null);

  // Displayed chapter: follows progress unless the user pins another area via
  // the dots or a Travel button.
  const cur = Math.min(Math.max(pinned ?? currentIdx, 0), chapters.length - 1);
  const chapter = chapters[cur];

  const chSteps = useMemo(
    () =>
      chapter
        ? (status.idx.stepsByChapter.get(chapter.id) ?? []).filter(
            (s) => status.isRouteVisible(s, progress) && status.isFilterVisible(s, progress),
          )
        : [],
    [chapter, progress],
  );
  const available = useMemo(
    () => chSteps.filter((s) => status.isAvailable(s, progress)),
    [chSteps, progress],
  );

  const store = useStore();

  // New-path reveal (mockup-d-focus): steps that become available for the
  // first time are "fresh" — gold sub-heading, "new" tags, hero glow — and are
  // then recorded as seen. Mockup-d-focus persists the same `known` set.
  const fresh = useMemo(
    () => available.filter((s) => !progress.known[s.id]),
    [available, progress.known],
  );
  useEffect(() => {
    if (fresh.length === 0) return;
    store.markKnown(fresh.map((s) => s.id));
  }, [fresh, store]);

  if (!chapter) return null; // no visible chapters at all (e.g. every filter off)

  const hero = available.find((s) => s.id === heroId) ?? available[0];
  const rest = available.filter((s) => s !== hero);
  const freshRest = fresh.filter((s) => s !== hero);
  const heroFresh = hero ? fresh.some((s) => s.id === hero.id) : false;
  const allDone = chSteps.length > 0 && chSteps.every((s) => status.isDone(s, progress));
  const nextChapter = chapters[cur + 1];
  const nextLocked = !!nextChapter && cur + 1 > currentIdx;
  const counts = status.chapterProgress(chapter.id, progress);

  return (
    <div className="grid w-full gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col items-center">
        {/* Area dots: visited areas before/at the current one are reachable */}
        <div role="group" aria-label="Areas" className="flex flex-wrap justify-center gap-3 py-2">
          {chapters.map((c, i) => {
            const reachable = i <= currentIdx;
            const active = i === cur;
            return (
              <button
                key={c.id}
                type="button"
                aria-label={`${c.name}${active ? " (current area)" : reachable ? "" : " (locked)"}`}
                aria-current={active ? "true" : undefined}
                disabled={!reachable}
                onClick={() => setPinned(i)}
                className={`tap act flex h-6 min-w-0 items-center justify-center border ${active ? "dot-current" : ""}`}
                style={{
                  width: 10,
                  minWidth: 10,
                  minHeight: 10,
                  padding: 0,
                  transform: "rotate(45deg)",
                  borderColor: active ? "var(--ember)" : "var(--faint)",
                  background: active ? "var(--ember)" : reachable ? "var(--gold)" : "transparent",
                  opacity: reachable ? 1 : 0.35,
                  cursor: reachable ? "pointer" : "default",
                }}
              />
            );
          })}
        </div>

        {/* Chapter head */}
        <header className="mt-4 mb-2 max-w-xl text-center">
          <p className="text-xs uppercase tracking-[0.42em] text-faint">
            Area {cur + 1} of {chapters.length}
          </p>
          <h2 className="mt-2 text-2xl font-semibold uppercase tracking-wide">{chapter.name}</h2>
          <div className="relative mx-auto mt-3 h-px w-48" aria-hidden="true">
            <span className="absolute inset-0" style={{ background: "var(--hairline)" }} />
            <span
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-bg px-2 text-[0.55rem] text-gold"
            >
              ◆
            </span>
          </div>
          {chapter.note && <p className="mt-3 text-sm italic text-muted">{chapter.note}</p>}
          <p className="mt-3 flex items-center justify-center gap-3 text-sm text-muted">
            <span>
              {counts.done} / {counts.total}
              {counts.optionalTotal > 0 && ` (+${counts.optionalDone}/${counts.optionalTotal} optional)`}
            </span>
            <span
              className="h-[3px] w-32 overflow-hidden"
              style={{ background: "color-mix(in oklab, var(--edge2) 40%, transparent)" }}
              aria-hidden="true"
            >
              <span
                className="progress-fill block h-full"
                style={{
                  width: `${counts.total ? (100 * counts.done) / counts.total : 0}%`,
                  background: "var(--gold)",
                }}
              />
            </span>
          </p>
        </header>

        {/* Stage: hero card or the clear / nothing-available states */}
        {hero ? (
          <HeroCard key={hero.id} step={hero} fresh={heroFresh} />
        ) : allDone ? (
          <div className="focus-hero card rise mt-4 w-full max-w-xl p-8 text-center">
            <span aria-hidden="true" className="block text-3xl text-gold">✦</span>
            <h3 className="mt-2 text-lg font-semibold uppercase tracking-[0.3em]">Area clear</h3>
            <p className="mt-1 text-sm italic text-muted">
              Everything in {chapter.name} is done.
            </p>
            {nextChapter && !nextLocked && (
              <button
                type="button"
                className="tap act mt-6 rounded-lg border-2 px-8 text-sm font-semibold uppercase tracking-[0.24em]"
                style={{
                  borderColor: "var(--muted)",
                  outline: "1px solid var(--hairline)",
                  outlineOffset: 4,
                  color: "var(--ink)",
                }}
                onClick={() => setPinned(Math.min(cur + 1, chapters.length - 1))}
              >
                Travel — {nextChapter.name}
              </button>
            )}
            {!nextChapter && <p className="mt-6 text-sm italic text-faint">The journey continues…</p>}
          </div>
        ) : (
          <div className="focus-hero card rise mt-4 w-full max-w-xl p-8 text-center">
            <h3 className="text-lg font-semibold uppercase tracking-[0.3em]">Nothing available</h3>
            <p className="mt-1 text-sm italic text-muted">
              Progress elsewhere to unlock the remaining steps.
            </p>
          </div>
        )}

        {nextLocked && (
          <p className="mt-10 text-center text-sm italic text-faint">
            <span
              className="inline-block border border-dashed px-6 py-3"
              style={{ borderColor: "var(--hairline)" }}
            >
              <b className="text-sm font-semibold uppercase not-italic tracking-[0.15em] text-muted">
                {nextChapter.name}
              </b>{" "}
              · lies beyond — finish this area first
            </span>
          </p>
        )}
      </div>

      {/* Also Open rail */}
      <aside
        aria-labelledby="also-open-heading"
        className="self-start lg:sticky lg:top-16"
      >
        <h2
          id="also-open-heading"
          className="text-center text-sm font-semibold uppercase tracking-[0.34em] text-muted"
        >
          Also Open
        </h2>
        {rest.length === 0 ? (
          <p className="mt-1 text-center text-xs italic text-faint">no other open paths</p>
        ) : freshRest.length > 0 ? (
          <p className="mt-1 text-center text-xs font-semibold text-gold">
            <span aria-hidden="true">◆</span> {freshRest.length} new path
            {freshRest.length === 1 ? "" : "s"} revealed
          </p>
        ) : (
          <p className="mt-1 text-center text-xs italic text-faint">
            {rest.length} open path{rest.length === 1 ? "" : "s"} · click one to make it your main
            objective
          </p>
        )}
        <div className="mt-4 grid gap-3">
          {rest.map((s) => (
            <AlsoOpenPill
              key={s.id}
              step={s}
              fresh={fresh.some((f) => f.id === s.id)}
              onFocus={() => {
                setHeroId(s.id);
                try {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                } catch {
                  // no window: no-op
                }
              }}
            />
          ))}
          {rest.length === 0 && (
            <p className="px-4 py-4 text-center text-sm italic text-faint">
              Nothing else to do here right now.
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}

/** The big center card for the focused objective (mockup .hero). */
function HeroCard({ step, fresh = false }: { step: Step; fresh?: boolean }) {
  const progress = useProgress();
  const store = useStore();
  const { toggleStep, celebrate } = useStepActions();

  const character = step.character
    ? status.idx.characterById.get(step.character)?.name
    : undefined;
  const quest = status.idx.questById.get(step.quest);
  const isBoss = step.type === "boss";
  const dlStatus = status.deadlineStatus(step, progress);
  const beforeStep = step.deadline ? status.idx.stepById.get(step.deadline.before) : undefined;
  const count = step.count != null ? (progress.counters[step.id] ?? 0) : null;
  // Counters clamp in the store; aria-disabled keeps focus at the bound.
  const atMin = count !== null && count <= 0;
  const atMax = count !== null && step.count != null && count >= step.count;
  const showUnverified = progress.settings.showUnverified && step.confidence;

  const decisionGroup = status.idx.routeGroupById
    ? [...status.idx.routeGroupById.values()].find((g) => g.decision_step === step.id)
    : undefined;
  const decisionUnset =
    decisionGroup && status.effectiveRoute(decisionGroup.id, progress) === undefined;

  return (
    <article
      id={`focus-${step.id}`}
      aria-label={stepName(step)}
      className={`focus-hero card rise mt-4 w-full max-w-xl p-7 text-center ${isBoss ? "focus-hero-boss border-2" : ""} ${fresh ? "fresh-glow" : ""}`}
      style={isBoss ? { borderColor: "var(--edge2)" } : undefined}
    >
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center ${isBoss ? "text-gold" : "text-ember"}`}
      >
        <TypeIcon type={step.type} className="h-9 w-9" />
      </span>
      <p className="mt-2 text-xs uppercase tracking-[0.34em] text-faint">
        {TYPE_LABELS[step.type] ?? step.type}
        {character && (
          <span>
            {" · "}
            <b className="font-semibold text-gold">{character}</b>
          </span>
        )}
      </p>
      {quest && quest.category !== "main" && (
        <p className="mt-1 text-xs uppercase tracking-[0.22em] text-muted">{quest.title}</p>
      )}
      <p
        className={`mx-auto mt-4 max-w-md leading-relaxed ${isBoss ? "text-lg font-medium" : "text-base"}`}
      >
        {step.text}
      </p>

      {dlStatus === "at-risk" && beforeStep && (
        <p className="mt-3 text-sm" style={{ color: "var(--sev-missable)" }}>
          <span aria-hidden="true">⏳</span> Do before {stepName(beforeStep)} — {step.deadline?.reason}
        </p>
      )}
      {dlStatus === "missed" && (
        <p role="alert" className="mt-3 text-sm" style={{ color: "var(--sev-fatal)" }}>
          <span aria-hidden="true">✖</span> Missed — {step.deadline?.reason}
        </p>
      )}
      {step.warning && (
        <p className="mt-3 text-sm" style={{ color: "var(--sev-warning)" }}>
          <span aria-hidden="true">⚠</span> {step.warning}
        </p>
      )}

      {/* Complete button / counter, matching the StepCard semantics (incl. the
          deadline confirmation guard via useStepActions). The check is the
          mockup's oversized "seal" (92px, 110px for bosses). */}
      <div className="mt-5 flex items-center justify-center">
        {step.type === "info" ? (
          <span className="text-xs text-faint">Informational step — nothing to do</span>
        ) : count != null ? (
          <div
            className="flex items-center gap-5"
            role="group"
            aria-label={`${stepName(step)} progress`}
          >
            <button
              type="button"
              className={`tap check-act rounded-full border text-xl leading-none ${atMin ? "opacity-40" : ""}`}
              style={{
                width: 54,
                height: 54,
                borderColor: "var(--edge2)",
                color: "var(--gold)",
              }}
              aria-label="Decrease count"
              aria-disabled={atMin || undefined}
              onClick={() => {
                if (count === null || atMin) return;
                store.setCounter(step.id, count - 1);
              }}
            >
              −
            </button>
            <output
              aria-label={`${count} of ${step.count}`}
              className="min-w-12 text-center text-2xl font-semibold tabular-nums"
            >
              {/* Remounted on change so the number pops once. */}
              <span key={count} className="num-pop">
                {count}/{step.count}
              </span>
            </output>
            <button
              type="button"
              className={`tap check-act rounded-full border text-xl leading-none ${atMax ? "opacity-40" : ""}`}
              style={{
                width: 54,
                height: 54,
                borderColor: "var(--edge2)",
                color: "var(--gold)",
              }}
              aria-label="Increase count"
              aria-disabled={atMax || undefined}
              onClick={() => {
                if (count === null || atMax) return;
                const next = count + 1;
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
            aria-checked={false}
            aria-label={`Complete “${stepName(step)}”`}
            className="tap focus-check seal-beacon"
            style={{
              width: isBoss ? 110 : 92,
              height: isBoss ? 110 : 92,
              borderColor: isBoss ? "var(--gold)" : "var(--ember)",
              color: isBoss ? "var(--gold)" : "var(--ember)",
            }}
            onClick={() => toggleStep(step)}
          >
            <span aria-hidden="true">✓</span>
          </button>
        )}
      </div>

      {decisionGroup && (
        <div className="mt-4">
          {decisionUnset && (
            <p className="mb-2 text-xs italic text-muted">
              Route not chosen yet — pick one to reveal its steps.
            </p>
          )}
          <RouteSelector groupId={decisionGroup.id} />
        </div>
      )}

      <ConflictChips conflictIds={step.conflicts} />

      {(step.reward || showUnverified) && (
        <p className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm">
          {step.reward && (
            <span className="italic text-gold">
              <span aria-hidden="true">✦</span> Reward — {step.reward}
            </span>
          )}
          {showUnverified && (
            <span
              className="rounded border border-edge px-1.5 py-0.5 text-xs text-faint"
              title={`This detail is not fully verified (confidence: ${step.confidence}).`}
            >
              Unverified detail
            </span>
          )}
        </p>
      )}
    </article>
  );
}

/** A pill in the "Also Open" rail (mockup .pill). */
function AlsoOpenPill({
  step,
  fresh = false,
  onFocus,
}: {
  step: Step;
  fresh?: boolean;
  onFocus: () => void;
}) {
  const progress = useProgress();
  const character = step.character
    ? status.idx.characterById.get(step.character)?.name
    : undefined;
  const conflicted = status.hasWarningConflict(step);

  return (
    <button
      type="button"
      onClick={onFocus}
      className="focus-pill tap card act rise flex w-full flex-col items-center gap-1.5 p-4 text-center"
    >
      <span className="text-xs font-semibold uppercase tracking-[0.26em] text-gold">
        {character ?? TYPE_LABELS[step.type] ?? step.type}
      </span>
      <span className="flex flex-wrap items-center justify-center gap-2">
        <span aria-hidden="true" className="text-ember">
          <TypeIcon type={step.type} className="h-4 w-4" />
        </span>
        <span className="text-sm text-muted">{shortText(step.text)}</span>
        {fresh && (
          <span
            className="badge-new rounded-full border px-1.5 text-[0.65rem] font-semibold uppercase"
            style={{
              borderColor: "var(--vfx-gold)",
              color: "var(--vfx-gold)",
              background: "color-mix(in oklab, var(--vfx-gold) 14%, transparent)",
            }}
          >
            new
          </span>
        )}
        {conflicted && (
          <span className={`chip ${status.deadlineStatus(step, progress) === "at-risk" || status.deadlineStatus(step, progress) === "missed" ? "chip-missable" : "chip-exclusive"}`}>
            <span aria-hidden="true">⚠</span> risk
          </span>
        )}
      </span>
    </button>
  );
}
