/**
 * Settings page (spec §10): content filters, behaviour, route defaults and
 * progress data (export/import/reset), all persisted via the progress store.
 */
import { createFileRoute } from "@tanstack/react-router";

import { SettingsPanel } from "../../components/SettingsPanel";

export const Route = createFileRoute("/settings/")({
  head: () => ({ meta: [{ title: "Settings — DS3 quest timeline" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-6">
      <h1 className="text-xl font-semibold">Settings</h1>
      <SettingsPanel />
    </div>
  );
}
