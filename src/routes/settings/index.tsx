/**
 * Settings page (spec §10): content filters, behaviour, route defaults and
 * progress data (export/import/reset), all persisted via the progress store.
 */
import { createFileRoute } from "@tanstack/react-router";

import { OverallProgress } from "../../components/ProgressBar";
import { SettingsPanel } from "../../components/SettingsPanel";

export const Route = createFileRoute("/settings/")({
  head: () => ({ meta: [{ title: "Settings — DS3 quest timeline" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-6">
      <header className="space-y-3">
        <div>
          <p className="text-xs uppercase tracking-[0.42em] text-faint">
            Preferences · your journey, your rules
          </p>
          <h1 className="mt-1 text-xl font-semibold">Settings</h1>
          <p className="mt-1 text-sm italic text-muted">
            Filters, route defaults, and your progress — kept on this device.
          </p>
        </div>
        <OverallProgress />
      </header>
      <SettingsPanel />
    </div>
  );
}
