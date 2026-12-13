/**
 * Accessible settings toggle (role=switch): label, description and the current
 * state in text, so the setting is never color-only (spec §12).
 */
import { store, useProgress } from "../lib/store";
import type { Settings } from "../lib/progress";

export function SettingToggle({
  settingKey,
  label,
  description,
}: {
  settingKey: keyof Settings;
  label: string;
  description: string;
}) {
  const progress = useProgress();
  const value = progress.settings[settingKey];
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() => store.updateSettings({ [settingKey]: !value })}
      className="tap row-act flex w-full items-center gap-3 px-2 py-2 text-left"
    >
      <span
        aria-hidden="true"
        className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200"
        style={{
          borderColor: value ? "var(--ember)" : "var(--edge)",
          background: value ? "color-mix(in oklab, var(--ember) 30%, transparent)" : "transparent",
        }}
      >
        {/* The knob slides with a springy overshoot rather than snapping. */}
        <span
          className="absolute h-4 w-4 rounded-full"
          style={{
            left: value ? "calc(100% - 1.25rem)" : "0.25rem",
            background: value ? "var(--ember)" : "var(--muted)",
            transition:
              "left var(--dur) var(--ease-spring), background-color var(--dur) var(--ease-out)",
          }}
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-faint">{description}</span>
      </span>
      <span className="shrink-0 text-xs text-muted">{value ? "On" : "Off"}</span>
    </button>
  );
}
