/**
 * Contrast guard (spec §12, issue #20): the design tokens in src/index.css
 * must keep every text/background pair at WCAG AA (≥ 4.5:1) in both themes —
 * including the severity chips, whose background is color-mix(in oklab) of the
 * severity color over the card surface. Lighthouse could not be run in the
 * sandbox, so the contrast part of its a11y audit is pinned here instead.
 */
import { test } from "bun:test";
import assert from "node:assert";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../index.css", import.meta.url), "utf-8");

type Rgb = [number, number, number]; // 0..1 linear-light space helpers below

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function luminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map(srgbToLinear) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const la = luminance(hexToRgb(a));
  const lb = luminance(hexToRgb(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** color-mix(in oklab, a pa%, b (1-pa)%) as rendered by the browser. */
function oklabMix(a: string, b: string, pa: number): string {
  const toOklab = (hex: string) => {
    const [r, g, bl] = hexToRgb(hex).map(srgbToLinear) as [number, number, number];
    const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * bl;
    const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * bl;
    const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * bl;
    const [l_, m_, s_] = [l, m, s].map((x) => Math.cbrt(x)) as [number, number, number];
    return [
      0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
      1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
      0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
    ] as const;
  };
  const [La, Aa, Ba] = toOklab(a);
  const [Lb, Ab, Bb] = toOklab(b);
  const L = La * pa + Lb * (1 - pa);
  const A = Aa * pa + Ab * (1 - pa);
  const B = Ba * pa + Bb * (1 - pa);
  const l_ = L + 0.3963377774 * A + 0.2158037573 * B;
  const m_ = L - 0.1055613458 * A - 0.0638541728 * B;
  const s_ = L - 0.0894841775 * A - 1.291485548 * B;
  const [l, m, s] = [l_, m_, s_].map((x) => x ** 3) as [number, number, number];
  const rl = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gl = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  const gamma = (x: number) =>
    12.92 * x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
  const toByte = (x: number) =>
    Math.round(Math.min(1, Math.max(0, gamma(x))) * 255);
  return (
    "#" +
    [toByte(rl), toByte(gl), toByte(bl)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

/** Parse `--token: #hex;` pairs out of a named CSS block. */
function tokensOf(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(block))) out[m[1]!] = m[2]!.toLowerCase();
  return out;
}

function blockAfter(marker: string): string {
  const i = css.indexOf(marker);
  assert.ok(i >= 0, `marker ${marker} not found in index.css`);
  return css.slice(i, i + 2000);
}

const dark = tokensOf(blockAfter(":root {"));
const light = tokensOf(blockAfter('[data-theme="light"] {'));

const SEVERITIES = ["sev-fatal", "sev-missable", "sev-exclusive", "sev-warning"];

for (const [theme, t] of [["dark (default)", dark], ["light", light]] as const) {
  test(`${theme}: text tokens reach WCAG AA on their surfaces`, () => {
    const pairs: Array<[string, string, string]> = [
      ["ink", "bg", "body text on page"],
      ["ink", "paper", "text on card"],
      ["muted", "paper", "secondary text on card"],
      ["faint", "paper", "tertiary text on card"],
      ["gold", "paper", "accent text on card"],
      ["ember", "paper", "ember text on card"],
      ["ok", "paper", "success text on card"],
    ];
    for (const [fg, bg, label] of pairs) {
      assert.ok(t[fg], `missing token --${fg}`);
      assert.ok(t[bg], `missing token --${bg}`);
      const r = contrast(t[fg]!, t[bg]!);
      assert.ok(
        r >= 4.5,
        `${label}: ${t[fg]} on ${t[bg]} = ${r.toFixed(2)} < 4.5`,
      );
    }
  });

  test(`${theme}: severity chips (11px text) reach WCAG AA`, () => {
    for (const sev of SEVERITIES) {
      const fg = t[sev]!;
      const chipBg = oklabMix(fg, t["paper"]!, 0.14); // .chip background
      const onCard = contrast(fg, t["paper"]!);
      const onChip = contrast(fg, chipBg);
      assert.ok(
        onCard >= 4.5,
        `${sev} on card: ${onCard.toFixed(2)} < 4.5`,
      );
      assert.ok(
        onChip >= 4.5,
        `${sev} on chip background: ${onChip.toFixed(2)} < 4.5`,
      );
    }
  });
}
