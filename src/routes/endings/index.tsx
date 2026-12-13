/**
 * Endings page (spec §8): one card per ending with its live checklist and
 * route-exclusion banner. Checklist entries jump to the step in the timeline.
 */
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { EndingCard } from "../../components/EndingCard";
import { RouteSelector } from "../../components/RouteSelector";
import { ds3 } from "../../lib/model";

export const Route = createFileRoute("/endings/")({
  head: () => ({ meta: [{ title: "Endings — DS3 quest timeline" }] }),
  component: EndingsPage,
});

function EndingsPage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6">
      <h1 className="text-xl font-semibold">Endings</h1>
      <div className="card p-4">
        <p className="text-sm text-muted">
          Pick the ending you are going for to reveal its final step in the timeline. Every ending’s
          checklist below updates live with your progress.
        </p>
        <RouteSelector groupId="ending_choice" heading="Ending choice" />
      </div>
      <div className="space-y-4">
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
