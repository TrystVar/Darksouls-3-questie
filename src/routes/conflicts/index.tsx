/**
 * Conflicts reference index (spec §8): grouped by severity with search; each
 * entry links to the affected quests and to the steps that reference it (which
 * jump to the step in the timeline). Secondary to the inline timeline display.
 */
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { ConflictsIndex } from "../../components/ConflictsIndex";
import { OverallProgress } from "../../components/ProgressBar";

export const Route = createFileRoute("/conflicts/")({
  head: () => ({ meta: [{ title: "Conflicts — DS3 quest timeline" }] }),
  component: ConflictsPage,
});

function ConflictsPage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6">
      <header className="space-y-3">
        <div>
          <p className="text-xs uppercase tracking-[0.42em] text-faint">Reference · what breaks what</p>
          <h1 className="mt-1 text-xl font-semibold">Conflicts</h1>
          <p className="mt-1 text-sm italic text-muted">
            Every conflict in the dataset, grouped by severity. These also appear inline on the step
            cards in the timeline — this page is the reference index.
          </p>
        </div>
        <OverallProgress />
      </header>
      <ConflictsIndex
        onGoToStep={(step) => {
          void navigate({ to: "/", search: { step: step.id } });
        }}
        onGoToQuest={(quest) => {
          void navigate({ to: "/quests", search: { q: quest.id } });
        }}
      />
    </div>
  );
}
