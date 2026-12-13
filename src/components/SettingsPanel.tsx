/**
 * Settings page (spec §10): content filters, behaviour, route defaults for every
 * route group (spec §6), and progress data — export/import as a JSON file and
 * a confirmed reset. All state changes go through the shared progress store.
 */
import { useEffect, useRef, useState } from "react";

import { ConfirmDialog } from "./ConfirmDialog";
import { usePresence } from "./motion";
import { RouteSelector } from "./RouteSelector";
import { SettingToggle } from "./SettingToggle";
import { ds3 } from "../lib/model";
import { status, store, useProgress } from "../lib/store";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card p-4" aria-labelledby={`settings-${title.replace(/\s+/g, "-").toLowerCase()}`}>
      <h2
        id={`settings-${title.replace(/\s+/g, "-").toLowerCase()}`}
        className="text-sm font-semibold uppercase tracking-wider text-gold"
      >
        {title}
      </h2>
      <div className="mt-2 space-y-1">{children}</div>
    </section>
  );
}

export function SettingsPanel() {
  const progress = useProgress();
  // The status line announces itself, then fades away after a few seconds.
  const [message, setMessage] = useState<{ text: string; id: number } | null>(null);
  const messageSeq = useRef(0);
  const lastMessage = useRef("");
  const messagePresence = usePresence(!!message);
  const announce = (text: string) => setMessage({ text, id: ++messageSeq.current });
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!message) return;
    lastMessage.current = message.text;
    const timer = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(timer);
  }, [message]);

  const doneCount = Object.keys(progress.done).length;
  const counterCount = Object.keys(progress.counters).length;

  function exportFile() {
    try {
      const blob = new Blob([store.exportJson()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "ds3-quest-progress.json";
      a.click();
      URL.revokeObjectURL(url);
      announce("Exported ds3-quest-progress.json.");
    } catch {
      announce("Export failed — your browser blocked the download.");
    }
  }

  async function importFile(file: File) {
    try {
      const json = await file.text();
      store.importJson(json);
      announce("Progress imported.");
    } catch {
      announce("Import failed — not a valid progress file.");
    }
  }

  return (
    <div className="space-y-4">
      <Section title="Content">
        <SettingToggle
          settingKey="includeDlc"
          label="Include DLC"
          description="Show the Ashes of Ariandel and The Ringed City chapters and quests."
        />
        <SettingToggle
          settingKey="includeOptional"
          label="Include optional content"
          description="Count and show optional steps (side bosses, detours)."
        />
        <SettingToggle
          settingKey="hideCompleted"
          label="Hide completed steps"
          description="Remove steps you have already ticked off from the timeline."
        />
        <SettingToggle
          settingKey="showUnverified"
          label="Show unverified details"
          description="Badge steps whose details could not be fully verified."
        />
      </Section>

      <Section title="Behaviour">
        <SettingToggle
          settingKey="focusMode"
          label="Focus mode"
          description="Open the timeline one objective at a time. Turn off to always load the full timeline view."
        />
        <SettingToggle
          settingKey="autoScroll"
          label="Auto-scroll to current chapter"
          description="On load, jump the timeline to where you are in the game."
        />
      </Section>

      <Section title="Route defaults">
        {ds3.route_groups.map((group) => {
          const chosen = status.effectiveRoute(group.id, progress);
          return (
            <div key={group.id}>
              {!chosen && (
                <p className="mt-1 text-xs text-muted italic">
                  Route not chosen yet — its steps stay hidden until you pick one.
                </p>
              )}
              <RouteSelector groupId={group.id} allowNone />
            </div>
          );
        })}
      </Section>

      <Section title="Progress data">
        <p className="text-sm text-muted">
          {doneCount} completed {doneCount === 1 ? "step" : "steps"}
          {counterCount > 0 && ` · ${counterCount} counted ${counterCount === 1 ? "step" : "steps"}`} ·
          saved in this browser only.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="tap act rounded-lg border border-edge px-4 text-sm" onClick={exportFile}>
            Export progress…
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Import progress from a JSON file"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              if (file) void importFile(file);
              e.currentTarget.value = "";
            }}
          />
          <button
            type="button"
            className="tap act rounded-lg border border-edge px-4 text-sm"
            onClick={() => fileRef.current?.click()}
          >
            Import progress…
          </button>
          <button
            type="button"
            className="tap act rounded-lg px-4 text-sm font-medium"
            style={{
              background: "color-mix(in oklab, var(--sev-fatal) 14%, transparent)",
              border: "1px solid var(--sev-fatal)",
              color: "var(--sev-fatal)",
            }}
            onClick={() => setConfirmReset(true)}
          >
            Reset progress…
          </button>
        </div>
        {messagePresence.mounted && (
          <p
            key={message?.id ?? "exit"}
            role="status"
            data-state={messagePresence.state}
            className="toast mt-2 rounded-lg px-3 py-2 text-sm text-muted"
            style={{
              border: "1px solid color-mix(in oklab, var(--ember) 35%, transparent)",
              background: "color-mix(in oklab, var(--ember) 10%, transparent)",
            }}
          >
            {message?.text ?? lastMessage.current}
          </p>
        )}
      </Section>

      <Section title="Sources and unverified details">
        <p className="text-sm text-muted">
          The quest data is compiled from the sources below. Steps the sources disagree on carry an
          “Unverified detail” badge.
        </p>
        <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-faint">Sources</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm text-muted">
          {ds3.meta.sources.map((source) => (
            <li key={source}>{source}</li>
          ))}
        </ul>
        <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-faint">Notes</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm italic text-muted">
          {ds3.meta.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </Section>

      <ConfirmDialog
        open={confirmReset}
        title="Reset ALL progress?"
        tone="danger"
        confirmLabel="Reset progress"
        cancelLabel="Keep my progress"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          store.resetProgress();
          setConfirmReset(false);
          announce("Progress reset.");
        }}
      >
        <p>
          Every tick and counter will be cleared — {doneCount} completed{" "}
          {doneCount === 1 ? "step" : "steps"}. Your route choices and settings are kept. This
          cannot be undone — export first if you want a backup.
        </p>
      </ConfirmDialog>
    </div>
  );
}
