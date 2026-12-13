# Design tokens — “Focus” direction (D)

The Stage 3 implementation follows direction D (“Focus”) from the Stage 2b
mockups. This sheet is the map from the mockup tokens
(`docs/mockups/mockup-d-focus.html`) to the live CSS variables in
`src/index.css`, so later changes stay in sync.

## Color

Two themes, switched at runtime via `[data-theme="light"]` on `<html>`.
Dark (“boreal night”) is the default; first load follows
`prefers-color-scheme`.

| Role | Dark (default) | Light | CSS variable | Tailwind utility |
|---|---|---|---|---|
| Page background | `#0d1a2e` | `#c9d8e4` | `--bg` | `bg-bg` |
| Card surface | `#152238` | `#eef4f8` | `--paper` | `bg-paper` |
| Raised surface | `#1a2a42` | `#f9fcfe` | `--paper2` | `bg-paper2` |
| Border | `#3a5470` | `#8ba4b8` | `--edge` | `border-edge` |
| Strong border | `#4a6478` | `#4a6478` | `--edge2` | `border-edge2` |
| Text (primary) | `#dce8f2` | `#1a2836` | `--ink` | `text-ink` |
| Text (secondary) | `#a4bccd` | `#3e5568` | `--muted` | `text-muted` |
| Text (tertiary) | `#7c94a8` | `#5a7488` | `--faint` | `text-faint` |
| Accent (gold) | `#9fc9e4` | `#2e5a7a` | `--gold` | `text-gold`, `border-gold` |
| Accent (ember) | `#5fa8d0` | `#3e789c` | `--ember` | `text-ember`, `border-ember` |
| Success | `#7db88a` | `#4e7050` | `--ok` | `text-ok`, `bg-ok` |
| Hairline | `rgba(126,148,168,.22)` | `rgba(74,100,120,.3)` | `--hairline` | — |
| Shadow | `rgba(4,10,18,.65)` | `rgba(30,50,70,.3)` | `--shadow` | — |

## Severity

Severity is never color alone — every chip, badge and banner also carries a
glyph and a text label (see `src/components/severities.tsx` and the legend in
`meta.severities`).

| Severity | Dark | Light | CSS variable | Tailwind utility | Glyph |
|---|---|---|---|---|---|
| `fatal` | `#e06c6c` | `#a03030` | `--sev-fatal` | `text-fatal` | ✕ |
| `missable` | `#d9a848` | `#8a6414` | `--sev-missable` | `text-missable` | ⏳ |
| `exclusive` | `#b48ce0` | `#6a4e8a` | `--sev-exclusive` | `text-exclusive` | ⚡ |
| `warning` | `#6ca8e0` | `#3e6a96` | `--sev-warning` | `text-sevwarning` | ⚠ |

## Typography

The mockups set the rhythm in Cinzel (display/labels) and Cormorant Garamond
(body); the app deliberately keeps Tailwind's system sans stack for zero
network requests and keeps the scale:

| Token | Mockup | App |
|---|---|---|
| Display | Cinzel Decorative, uppercase, wide tracking | `text-lg font-semibold uppercase tracking-widest` |
| Label / eyebrow | Cinzel, `0.68–0.8rem`, tracking `0.22em`, uppercase | `text-xs uppercase tracking-widest text-gold` |
| Body | Cormorant Garamond, ~1.05–1.12rem, line-height 1.55 | `text-sm leading-relaxed` (base step), `text-base font-medium` for boss cards |

## Spacing, radius, targets

| Token | Value | Where |
|---|---|---|
| Tap target minimum | 44 × 44 px | `.tap` class; checkbox, counters, chips, buttons |
| Card padding | `20–30px` mockup → `p-4`/`p-6` app | step cards; boss cards sit at the large end |
| Card radius | `12px` | `.card` |
| Chip radius | full pill (`999px`) | `.chip` |
| Section rhythm | `gap-4` inside chapters, `gap-6/8` between panels | timeline, quest log |
| Focus ring | `outline: 2px solid var(--ember); offset 2px` | `:focus-visible` in `src/index.css` |
| Motion | short fades only; disabled under `prefers-reduced-motion: reduce` | `src/index.css` |

## Both themes

The Timeline mockup (`mockup-d-focus.html`) has a working theme toggle (☀ in
the header) that swaps the light-theme variable overrides above, so both
themes are shown for the home page as the spec requires. The reference-page
mockups are dark-only; the light palette is the same override block
(`[data-theme="light"]` in `src/index.css`), applied across all pages in the
app. The app follows `prefers-color-scheme` on first load, then persists the
user's choice.

## Mockup pages

| Page | File |
|---|---|
| Timeline (both themes) | `mockup-d-focus.html` |
| Quest log | `mockup-d-quests.html` |
| Endings | `mockup-d-endings.html` |
| Conflicts | `mockup-d-conflicts.html` |
| Settings | `mockup-d-settings.html` |
| StepCard component gallery | `mockup-d-stepcard.html` |
| Dialogs & route selector | `mockup-d-dialogs.html` |

All are generated from `src/data/ds3_quests.json` by
`docs/mockups/generate.py` — regenerate with `python3 docs/mockups/generate.py`.
