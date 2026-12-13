/**
 * Shared severity helpers: canonical order for grouping and a glyph per
 * severity, so meaning is never carried by color alone (spec §12).
 */
import type { Severity } from "../lib/model";

export const SEVERITY_ORDER: Severity[] = ["fatal", "missable", "exclusive", "warning"];

const SEVERITY_GLYPH: Record<string, string> = {
  fatal: "☠",
  missable: "⌛",
  exclusive: "⇄",
  warning: "⚠",
};

export function severityGlyph(severity: string): string {
  return SEVERITY_GLYPH[severity] ?? "●";
}
