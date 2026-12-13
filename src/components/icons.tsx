/**
 * Simple line icons for every step type in meta.step_types, plus a generic one
 * for unknown types (spec §3: treat unknown types gracefully). Color comes from
 * currentColor so icons inherit text color.
 */
import type { JSX } from "react";

export type IconProps = { className?: string };

const sw = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const paths: Record<string, JSX.Element> = {
  reach: (
    <>
      <path d="M12 21s-7-4.6-7-11a7 7 0 0 1 14 0c0 6.4-7 11-7 11z" {...sw} />
      <circle cx="12" cy="10" r="2.4" {...sw} />
    </>
  ),
  talk: (
    <path
      d="M21 11.5c0 3.6-4 6.5-9 6.5-1 0-2-.1-2.9-.4L4 19l1.2-3.5C4.1 14.3 3 13 3 11.5 3 7.9 7 5 12 5s9 2.9 9 6.5z"
      {...sw}
    />
  ),
  collect: (
    <>
      <path d="M5 2h14l2 4H3l2-4zM3 6h18v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z" {...sw} />
      <path d="M16 10a4 4 0 0 1-8 0" {...sw} />
    </>
  ),
  give: (
    <>
      <circle cx="12" cy="12" r="9" {...sw} />
      <path d="M8 12h8m-3-3 3 3-3 3" {...sw} />
    </>
  ),
  buy: (
    <>
      <circle cx="12" cy="12" r="9" {...sw} />
      <path d="M15 8.5H10a2.5 2.5 0 0 0 0 5h4a2.5 2.5 0 0 1 0 5H8.5M12 6.5v11" {...sw} />
    </>
  ),
  use: (
    <>
      <circle cx="7.5" cy="15.5" r="4.5" {...sw} />
      <path d="M10.3 12.7 19 4m-2 2 3 3-2 2-3-3" {...sw} />
    </>
  ),
  kill: (
    <>
      <path d="M13.5 16.5 4 7V4h3l9.5 9.5" {...sw} />
      <path d="m11 19 6-6M15 15l4 4m0-3 2 2" {...sw} />
    </>
  ),
  boss: (
    <>
      <path d="M8 20v2h8v-2" {...sw} />
      <path d="M16 20a2 2 0 0 0 4-4v-4c0-4.4-2.6-8-8-8s-8 3.6-8 8v4a2 2 0 0 0 4 4" {...sw} />
      <circle cx="9" cy="12" r="1.2" fill="currentColor" />
      <circle cx="15" cy="12" r="1.2" fill="currentColor" />
    </>
  ),
  summon: (
    <>
      <circle cx="9" cy="7" r="3.4" {...sw} />
      <path d="M3 21v-1a5 5 0 0 1 5-5h1M19 8v6m-3-3h6" {...sw} />
    </>
  ),
  reload: (
    <>
      <path d="M21 4v6h-6M3 20v-6h6" {...sw} />
      <path d="M4.6 9A8 8 0 0 1 19 5.5L21 8M3 16l2.4 2.5A8 8 0 0 0 19.4 15" {...sw} />
    </>
  ),
  choice: (
    <>
      <circle cx="6" cy="6" r="2.8" {...sw} />
      <circle cx="6" cy="18" r="2.8" {...sw} />
      <circle cx="18" cy="12" r="2.8" {...sw} />
      <path d="M6 8.8v6.4M8.8 7c4.5.5 6.5 2.6 6.8 6.5" {...sw} />
    </>
  ),
  checkpoint: (
    <>
      <path d="M5 21V4m0 1c1-1 2.5-1.5 4.5-1.5S13 4 15 4s3-.8 4-.8V12c-1 0-2 .8-4 .8s-4-1-5.5-1S5 12 5 12" {...sw} />
    </>
  ),
  reward: (
    <>
      <path d="M4 11h16v10H4zM2 7h20v4H2zM12 11v10" {...sw} />
      <path d="M12 7C10.5 3.5 6 3.5 6 5.5S10 7 12 7zm0 0c1.5-3.5 6-3.5 6-1.5S14 7 12 7z" {...sw} />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" {...sw} />
      <path d="M12 11v5m0-8.2v.2" {...sw} />
    </>
  ),
  ending: (
    <path
      d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8L12 3z"
      {...sw}
    />
  ),
};

export const GENERIC_ICON = (
  <>
    <circle cx="12" cy="12" r="9" {...sw} />
    <path d="M9.5 9.5a2.6 2.6 0 1 1 3.8 2.3c-.9.5-1.3 1-1.3 2m0 3v.2" {...sw} />
  </>
);

/** Human labels used on cards and in screen-reader text. */
export const TYPE_LABELS: Record<string, string> = {
  reach: "Travel",
  talk: "Talk",
  collect: "Collect",
  give: "Give",
  buy: "Buy",
  use: "Use",
  kill: "Kill",
  boss: "Boss",
  summon: "Summon",
  reload: "Reload the area",
  choice: "Choice",
  checkpoint: "Checkpoint",
  reward: "Reward",
  info: "Note",
  ending: "Ending",
};

export function TypeIcon({ type, className }: { type: string } & IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {paths[type] ?? GENERIC_ICON}
    </svg>
  );
}
