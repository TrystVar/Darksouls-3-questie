/**
 * Endings page (spec §8, mockup-d-endings): the Anri route picker up top
 * (Ending D depends on it), the ending choice selector, then one card per
 * ending with its live checklist — laid out as a responsive two-column grid.
 */
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { EndingCard } from "../../components/EndingCard";
import { OverallProgress } from "../../components/ProgressBar";
import { RouteSelector } from "../../components/RouteSelector";
import { ds3 } from "../../lib/model";

export const Route = createFileRoute("/endings/")({
  head: () => ({ meta: [{ title: "Endings — DS3 quest timeline" }] }),
  component: EndingsPage,
});

function EndingsPage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6">
      <header className="space-y-3">
        <div>
          <p className="text-xs uppercase tracking-[0.42em] text-faint">The four ends</p>
          <h1 className="mt-1 text-xl font-semibold">Endings</h1>
          <p className="mt-1 text-sm italic text-muted">
            Requirements and a live checklist for every ending. Ending D depends on Anri’s route.
          </p>
        </div>
        <OverallProgress />
      </header>
      <div className="card p-4">
        <p className="text-sm text-muted">
          Pick the ending you are going for to reveal its final step in the timeline. Every ending’s
          checklist below updates live with your progress.
        </p>
        <RouteSelector groupId="anri_routes" heading="Anri’s route" allowNone />
        <RouteSelector groupId="ending_choice" heading="Ending choice" />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {ds3.endings.map((ending) => (
          <EndingCard
            key={ending.id}
            ending={ending}
            onGoTo={(step) => {
              void navigate({ to: "/", search: { step: step.id } });
            }}
          />
        ))}
      </div>
    </div>
  );
}
