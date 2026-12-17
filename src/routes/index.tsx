/**
 * Home page, two layouts (docs/mockups):
 * - "Focus" (mockup-d-focus.html, default): one area at a time with a single
 *   hero objective and an "Also Open" rail (components/FocusView.tsx).
 * - "Detail" (mockup-b-tracker.html, spec §10): Do-now panel, Missable/Warnings
 *   strips, then collapsible chapters with their steps on a vertical spine.
 *   Collapsed chapters don't render their cards (lazy render), the first
 *   incomplete chapter is marked “You are here”, and j/k/space drive the
 *   timeline by keyboard.
 * The choice persists in settings (focusMode); deep links (/?step=…) always
 * open the detail view.
 */
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { FocusView } from "../components/FocusView";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { DoNowPanel } from "../components/DoNowPanel";
import { OverallProgress, ProgressBar } from "../components/ProgressBar";
import { StepCard } from "../components/StepCard";
import { TimelineStrips } from "../components/TimelineStrips";
import type { Step } from "../lib/model";
import type { Progress } from "../lib/progress";
import { scrollToStep, status, store, useProgress } from "../lib/store";
import { useStepActions } from "../components/StepActions";
import { ds3 } from "../lib/model";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { step?: string } => ({
    step: typeof search.step === "string" ? search.step : undefined,
  }),
  component: TimelinePage,
});

/** Focus (default) vs Detail switch for the home page layout. */
function ViewToggle() {
  const progress = useProgress();
  const navigate = useNavigate();
  const focus = progress.settings.focusMode;
  const btn = (active: boolean) =>
    `tap act rounded-lg border px-3 py-1 text-xs font-medium ${
      active ? "" : "border-edge text-muted"
    }`;
  // An explicit layout choice also clears a deep-link ?step= param: that param
  // pins the page to the detail layout, which would otherwise make the Focus
  // button appear dead right after tapping a strip bullet (e.g. a missable).
  // Passing an empty search replaces the whole search (dropping ?step=),
  // while omitting `search` would keep it.
  const choose = (toFocus: boolean) => {
    store.updateSettings({ focusMode: toFocus });
    void navigate({ to: "/", search: {} });
  };
  return (
    <div role="group" aria-label="Timeline layout" className="flex gap-1 self-center">
      <button
        type="button"
        aria-pressed={focus}
        className={btn(focus)}
        style={focus ? { borderColor: "var(--ember)", color: "var(--ember)" } : undefined}
        onClick={() => choose(true)}
      >
        Focus
      </button>
      <button
        type="button"
        aria-pressed={!focus}
        className={btn(!focus)}
        style={!focus ? { borderColor: "var(--ember)", color: "var(--ember)" } : undefined}
        onClick={() => choose(false)}
      >
        Detail
      </button>
    </div>
  );
}

/** Filter chips shared by the timeline quick bar and (later) the Settings page. */function FilterBar() {
  const progress = useProgress();
  const s = progress.settings;
  const chips: [keyof typeof s, string][] = [
    ["includeDlc", "Include DLC"],
    ["includeOptional", "Include optional"],
    ["hideCompleted", "Hide completed"],
    ["showUnverified", "Show unverified"],
  ];
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Content filters">
      {chips.map(([key, label]) => {
        const value = s[key];
        return (
          <button
            key={key}
            type="button"
            role="switch"
            aria-checked={value}
            onClick={() => store.updateSettings({ [key]: !value })}
            className="tap act rounded-full px-3 text-xs font-medium"
            style={
              value
                ? {
                    background: "color-mix(in oklab, var(--ember) 24%, transparent)",
                    border: "1px solid var(--ember)",
                    color: "var(--ink)",
                  }
                : { background: "transparent", border: "1px solid var(--edge)", color: "var(--muted)" }
            }
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * The detail timeline keeps every step its content filters allow: completing a
 * step or leaving a route unchosen changes how the card is drawn, never whether
 * it exists. (The focus view and the quest log still apply full visibility.)
 */
function isDetailStep(step: Step, progress: Progress): boolean {
  return status.isFilterVisible(step, progress);
}

function Chapter({
  chapterId,
  isCurrent,
  defaultOpen,
  selectedStepId,
}: {
  chapterId: string;
  isCurrent: boolean;
  defaultOpen: boolean;
  selectedStepId?: string;
}) {
  const progress = useProgress();
  const chapter = status.idx.chapterById.get(chapterId)!;
  const [open, setOpen] = useState<boolean | null>(null);
  const expanded = open ?? defaultOpen;
  const counts = status.chapterProgress(chapterId, progress);
  const shownSteps = useMemo(
    () =>
      (status.idx.stepsByChapter.get(chapterId) ?? []).filter((s) => isDetailStep(s, progress)),
    [chapterId, progress],
  );
  if (shownSteps.length === 0) return null;

  return (
    <section
      id={`chapter-${chapterId}`}
      aria-labelledby={`chapter-${chapterId}-heading`}
      className="scroll-mt-20"
    >
      <h2 id={`chapter-${chapterId}-heading`}>
        <button
          type="button"
          aria-expanded={expanded}
          className="tap row-act flex w-full items-center gap-3 px-1 text-left"
          onClick={() => setOpen(!expanded)}
        >
          <span
            aria-hidden="true"
            className="chev text-lg"
            data-open={expanded}
            style={{ color: "var(--ember)" }}
          >
            ▸
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-base font-semibold">{chapter.name}</span>
              {chapter.kind === "optional" && (
                <span className="rounded border border-edge px-1.5 py-0.5 text-xs text-faint">Optional</span>
              )}
              {chapter.kind === "dlc" && (
                <span className="rounded border border-edge px-1.5 py-0.5 text-xs text-faint">DLC</span>
              )}
              {isCurrent && (
                <span className="chip chip-warning">
                  <span aria-hidden="true">◈</span> You are here
                </span>
              )}
            </span>
            {chapter.note && <span className="block truncate text-xs text-faint">{chapter.note}</span>}
          </span>
          <span className="w-24 shrink-0" aria-hidden="true">
            <ProgressBar
              counts={counts}
              label={`${chapter.name} progress`}
              showOptional={progress.settings.includeOptional}
            />
          </span>
        </button>
      </h2>
      {expanded && (
        <ol
          className="rise mt-2 ml-5 space-y-2 border-l-2 pl-5"
          style={{ borderColor: "var(--hairline)" }}
        >
          {shownSteps.map((step) => (
            <li key={step.id} className="spine relative">
              <StepCard step={step} selected={selectedStepId === step.id} showStageJump />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function TimelinePage() {
  const progress = useProgress();
  const { step: stepParam } = Route.useSearch();

  // Deep links (/?step=…) always open the detail view: they scroll to the
  // step's card, which the focus view (one hero card at a time) cannot show
  // when the step is completed, locked or in another area.
  if (progress.settings.focusMode && !stepParam) return <FocusMode />;
  return <DetailMode />;
}

function FocusMode() {
  const navigate = useNavigate();
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6 pb-24">
      <header className="space-y-3">
        <div className="flex items-center gap-3">
          <h1 className="min-w-0 flex-1 text-xl font-semibold">{ds3.meta.title}</h1>
          <ViewToggle />
        </div>
        <FilterBar />
        {/* Journey progress (mockup-d-focus sidebar) */}
        <OverallProgress />
      </header>
      {/* At-risk ("Missable now") objectives stay reachable from the focus
          view: they are the one thing you must not miss while playing. Tapping
          one opens it on the detail timeline. Warnings stay on the detail
          timeline only (spec: the focus view is one area, one objective). */}
      <TimelineStrips
        showWarnings={false}
        onGoTo={(s) => {
          void navigate({ to: "/", search: { step: s.id } });
        }}
      />
      <FocusView />
    </div>
  );
}

function DetailMode() {
  const progress = useProgress();
  const { toggleStep } = useStepActions();
  const { step: stepParam } = Route.useSearch();
  const currentChapterId = status.currentChapterId(progress);
  const [selectedStepId, setSelectedStepId] = useState<string | undefined>(undefined);
  const scrolledOnce = useRef(false);
  const lastScrolledStep = useRef<string | null>(null);

  const visibleStepIds = useMemo(
    () => status.idx.stepsSorted.filter((s) => isDetailStep(s, progress)).map((s) => s.id),
    [progress],
  );

  const goTo = useCallback((s: Step) => scrollToStep(s.id), []);

  // Deep links (/?step=<id>): expand the step's chapter, select and scroll to
  // it. The card may mount a frame or two after the chapter opens, so retry a
  // few animation frames before giving up.
  useEffect(() => {
    if (!stepParam || lastScrolledStep.current === stepParam) return;
    lastScrolledStep.current = stepParam;
    setSelectedStepId(stepParam);
    let attempts = 0;
    let raf = 0;
    const tryScroll = () => {
      const el = document.getElementById(`step-${stepParam}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      if (attempts++ < 10) raf = requestAnimationFrame(tryScroll);
    };
    tryScroll();
    return () => cancelAnimationFrame(raf);
  }, [stepParam]);

  // Auto-scroll to the current chapter on load (can be disabled in Settings).
  useEffect(() => {
    if (scrolledOnce.current) return;
    scrolledOnce.current = true;
    if (stepParam) return; // deep link scroll handled above
    if (!progress.settings.autoScroll || !currentChapterId) return;
    try {
      document
        .getElementById(`chapter-${currentChapterId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      // no document: no-op
    }
  }, [progress.settings.autoScroll, currentChapterId, stepParam]);

  // Keyboard: j/k next/previous visible step, space toggles the selected one.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (target?.closest('[role="dialog"], [role="radiogroup"]')) return;
      if (visibleStepIds.length === 0) return;

      if (e.key === "j" || e.key === "k") {
        e.preventDefault();
        setSelectedStepId((prev) => {
          const i = prev ? visibleStepIds.indexOf(prev) : -1;
          const next =
            e.key === "j"
              ? Math.min(i + 1, visibleStepIds.length - 1)
              : Math.max(i - 1, 0);
          const id = visibleStepIds[next];
          if (id) scrollToStep(id);
          return id;
        });
      } else if (e.key === " " && selectedStepId) {
        e.preventDefault();
        const step = status.idx.stepById.get(selectedStepId);
        if (step) toggleStep(step);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [visibleStepIds, selectedStepId, toggleStep]);

  const chapters = status.idx.chaptersSorted;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6 pb-24">
      <header className="space-y-3">
        <div className="flex items-center gap-3">
          <h1 className="min-w-0 flex-1 text-xl font-semibold">{ds3.meta.title}</h1>
          <ViewToggle />
        </div>
        <FilterBar />
        <OverallProgress />
      </header>

      <DoNowPanel onGoTo={goTo} />
      <TimelineStrips onGoTo={goTo} />

      <nav aria-label="Chapters" className="flex flex-wrap gap-1.5 text-xs">
        {chapters.map((c) => (
          <a
            key={c.id}
            href={`#chapter-${c.id}`}
            className="rounded-full border border-edge px-2 py-0.5 text-muted transition-colors duration-150 hover:border-ember hover:text-ember"
          >
            {c.name}
          </a>
        ))}
      </nav>

      <div className="space-y-6">
        {chapters.map((c) => (
          <Chapter
            key={c.id}
            chapterId={c.id}
            isCurrent={c.id === currentChapterId}
            defaultOpen={
              c.id === currentChapterId ||
              (!!stepParam && (status.idx.stepsByChapter.get(c.id) ?? []).some((s) => s.id === stepParam))
            }
            selectedStepId={selectedStepId}
          />
        ))}
      </div>

      {/* Jump to current (floating) */}
      {currentChapterId && (
        <button
          type="button"
          className="tap act fixed bottom-4 right-4 z-40 rounded-full border px-4 py-2 text-sm font-medium shadow-lg"
          style={{
            background: "var(--paper2)",
            borderColor: "var(--ember)",
            color: "var(--ember)",
          }}
          onClick={() => {
            try {
              document
                .getElementById(`chapter-${currentChapterId}`)
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            } catch {
              // no document: no-op
            }
          }}
        >
          <span aria-hidden="true">◈</span> Jump to current
        </button>
      )}
    </div>
  );
}
