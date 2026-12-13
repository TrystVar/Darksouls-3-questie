/**
 * Horizontal progress bar with a textual “done / total” label, so progress is
 * never color-only. Optional steps are counted separately (spec §7).
 */
import { status, useProgress } from "../lib/store";
import type { ProgressCounts } from "../lib/status";

export function ProgressBar({
  counts,
  label,
  showOptional = false,
}: {
  counts: ProgressCounts;
  label: string;
  showOptional?: boolean;
}) {
  const total = counts.total + (showOptional ? counts.optionalTotal : 0);
  const done = counts.done + (showOptional ? counts.optionalDone : 0);
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div aria-label={label}>
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="text-muted tabular-nums">
          {/* Remounted when the count changes so it pops once. */}
          <span key={`${done}/${total}`} className="num-pop">
            {done}/{total}
          </span>
          {showOptional && counts.optionalTotal > 0 && (
            <span className="text-faint"> (+{counts.optionalDone}/{counts.optionalTotal} optional)</span>
          )}
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${label}: ${pct}%`}
        className="mt-1 h-2 overflow-hidden rounded-full"
        style={{ background: "color-mix(in oklab, var(--edge) 40%, transparent)" }}
      >
        <div
          className="progress-fill h-full rounded-full"
          style={{ width: `${pct}%`, background: "var(--ember)" }}
        />
      </div>
    </div>
  );
}

/** Whole-game progress over all visible non-optional steps. */
export function OverallProgress() {
  const progress = useProgress();
  const counts = status.overallProgress(progress);
  return <ProgressBar counts={counts} label="Game progress" showOptional />;
}
