# DS3 Questie — Dark Souls III quest timeline

A WoW-style quest log and timeline for every Dark Souls III side quest, meant to sit open
on a phone next to the game. You scroll a progression-ordered timeline, tick steps as you
do them, and always see what is currently available — plus what is about to become
missable.

Frontend only: no accounts, no backend, no database. The whole dataset ships in the bundle,
progress lives in `localStorage`, and the site is a static build deployed to GitHub Pages.

- **Stack:** Vite · React 19 · TypeScript · Tailwind CSS 4 · TanStack Router
- **Data:** `src/data/ds3_quests.json` (v1.0.0) — the single source of truth
- **Live site:** <https://trystvar.github.io/Darksouls-3-questie/>

## Quick start

```sh
bun install
bun run dev        # http://localhost:5173
```

## Scripts

| Command | What it does |
|---|---|
| `bun run dev` | Vite dev server with HMR |
| `bun run build` | validates the data, then builds the static site into `dist/` |
| `bun run preview` | serves the built `dist/` locally |
| `bun run check` | `tsc --noEmit` typecheck (no emit) |
| `bun run validate` | runs `scripts/validate-data.ts` on its own |
| `bun test` | validates the data, then runs the whole Bun test suite |

`bun run build` and `bun test` both start with the data validator, so broken data can never
reach a deploy or a green test run.

## The data file is the source of truth

Everything the site renders comes from `src/data/ds3_quests.json`, imported at build time
(`src/lib/model.ts`). Nothing is hand-copied into components — if a quest, step, warning or
location is not in the JSON, it does not exist in the app.

To update the content:

1. Edit `src/data/ds3_quests.json` (or drop in a new copy; `JSON-Data/ds3_quests.json` is
   the pristine upstream copy — `diff` the two when in doubt).
2. Run `bun run validate`. Fix every error it prints.
3. Run `bun test` and `bun run build`.

`meta.version` is displayed in the footer, so bump it when the data changes. The types in
`src/lib/model.ts` mirror the schema; a schema change is the only reason to touch code
when the data changes.

### How the validator works

`scripts/validate-data.ts` exports `validateData(d)` (so it is unit-testable) and runs as a
CLI. It fails with exit code 1 — and therefore fails the build — on:

1. duplicate `steps[].id` or duplicate `steps[].order`
2. a `requires` id that does not exist, or that points at a step with an **equal or higher**
   `order` (a forward dependency would break the timeline)
3. a missing `deadline.before` target
4. unknown `chapter`, `quest`, `character` or `conflicts[]` references, including on
   quests, characters and endings (`endings[].excludes` too)
5. a `route` id that is not an option of any route group, or a missing `decision_step`
6. a `quests[].step_ids` or `endings[].steps` entry that does not exist
7. a dependency cycle

An unknown `steps[].type` is a **warning**, not an error: the UI renders unknown types
gracefully (generic icon, text still shown). On success it prints a summary — step, quest,
chapter and conflict counts, plus how many steps carry confidence flags, deadlines,
conflict references and routes.

Try it: `bun scripts/validate-data.ts path/to/other.json`.

## Architecture

One direction of data flow, no hidden state:

```
ds3_quests.json
   │            (build-time import)
   ▼
model.ts ── types + every index built once
   │
   ▼
status.ts ── pure functions: isDone / isVisible / isBlocked / isAvailable,
   │          objectives, deadlines, routes, conflicts, progress aggregation
   ▼
progress.ts ── Progress state, localStorage, sanitise, export/import, mutations
   │
   ▼
store.tsx ── the singleton store + React hooks (useProgress, useStore, useTheme)
   │
   ▼
components/ ── StepCard, DoNowPanel, TimelineStrips, FocusView, … (render only)
   │
   ▼
routes/ ── pages composed from those components
```

| File | Role |
|---|---|
| `src/lib/model.ts` | Schema types; `buildIndexes()` produces `stepById`, `questById`, `characterById`, `chapterById`, `conflictById`, `stepsByChapter`, `stepsByQuest`, `stepsByCharacter`, `routeToGroup`, `dependents` (reverse `requires`) and `deadlineTargets`. |
| `src/lib/status.ts` | Pure status logic and aggregations. `createStatus(data)` returns the whole API: visibility, availability, blocks, objectives, at-risk/missed deadlines, route options, ending availability, chapter/quest/overall progress. |
| `src/lib/progress.ts` | The `Progress` object, its `localStorage` persistence, `sanitizeProgress()` (drops ids that no longer exist), debounced writes, and `createProgressStore()` with every mutation (`setDone`, `setCounter`, `setRoute`, `setStage`, export/import/reset). |
| `src/lib/store.tsx` | Wires `status` and the single progress store together, exposes `useProgress()`/`useStore()` via `useSyncExternalStore`, plus theme handling and `scrollToStep()`. |
| `src/lib/search.ts` | Global search over step text, character names, quest titles and boss names; skips invisible steps. |
| `src/components/` | Presentation: `StepCard` (checkbox, counter, type icon, badges, inline conflict/missable panels), `DoNowPanel`, `TimelineStrips`, `FocusView`, `RouteSelector`, `ConfirmDialog`, `EndingCard`, `ConflictsIndex`, `SettingsPanel`, `GlobalSearch`, `CompletionVfx`, `motion.tsx` (presence/Collapse animation primitives), `icons.tsx`. |
| `src/routes/` | TanStack Router file routes: `/` (timeline), `/quests`, `/quests/$questId`, `/endings`, `/conflicts`, `/settings`; `__root.tsx` holds the shell, nav, search and footer. |
| `scripts/validate-data.ts` | The data validator above. |
| `docs/mockups/` | Stage 2b design mockups; `mockup-d-focus.html` is the direction the app follows. |

### Behaviour worth knowing

- **Two home layouts.** The Focus view is the default: one area, one hero objective, plus an
  "Also Open" rail. The Detail timeline is the full spec view — Do-now panel, Missable and
  Warnings strips, then collapsible chapters on a vertical spine. The toggle persists in
  `settings.focusMode`; deep links (`/?step=…`) always open the detail timeline.
- **Steps** are ordered by their global `order` and grouped into chapters. Collapsed chapters
  render no cards (lazy render). The first incomplete chapter is marked "You are here" and
  auto-scrolls into view unless `autoScroll` is off. A floating "Jump to current" button does
  the same on demand.
- **Availability** is `visible && !done && !blocked && every requires is done`. Objectives are
  grouped by chapter, capped at 12 with a "Show all" expander, and at-risk items are pinned to
  the top so they cannot be buried.
- **Routes** (Anri, Irina, Heysel/Sirris, ending choice) hide steps of unselected options.
  Steps whose `requires` are hidden by a route are reported as blocked rather than offered.
  Switching a route that already has progress asks for confirmation first.
- **Deadlines** show as `at-risk` (amber, "Do before: …") until the target step is completed,
  then as `missed` (red, reason inline under the card). Ticking a deadline target asks for
  confirmation listing what it may lock out. At-risk and missed steps also appear in the
  "Missable now" strip.
- **Conflicts** render inline on the step card (severity chips that expand in place) and in a
  "Warnings" strip for `fatal`/`exclusive` ones. The Conflicts page is only a searchable
  reference index.
- **Keyboard:** in the detail timeline `j`/`k` move between steps and `space` toggles the
  selected one.

## Progress state

Stored under the key `ds3-quest-progress-v1`:

```ts
type Progress = {
  v: 1;
  done: Record<string, true>;      // step id -> completed
  counters: Record<string, number>; // step id -> current count (steps with `count`)
  routes: Record<string, string>;   // route group id -> chosen option
  settings: { includeDlc, includeOptional, hideCompleted, showUnverified, autoScroll, focusMode };
  known: Record<string, true>;      // cosmetic: paths already revealed in the focus view
};
```

Writes are debounced (about 200 ms). Every read and write is wrapped in `try/catch`: if
storage is unavailable the app keeps working in memory and shows a notice. Stored ids are
never trusted — `sanitizeProgress()` drops anything that no longer exists in the JSON, so
swapping the data file cannot corrupt existing progress.

Settings → Data actions can export progress to a `.json` file, import one back (validated
before it is applied) and reset — the round trip preserves the object exactly.

## Accessibility and theming

- Dark theme by default, light theme available; the first load follows
  `prefers-color-scheme`, then the choice is remembered (`ds3-quest-theme`).
- All colours are CSS custom properties per theme (`src/index.css`). Severity and state are
  always conveyed by icon or text as well, never by colour alone; `src/lib/contrast.test.ts`
  checks the token pairs against WCAG AA in both themes.
- Tap targets are at least 44×44 px, the checkbox is reachable one-handed, everything is
  keyboard accessible with visible focus, dialogs trap focus, and state changes are announced
  through `aria-live`.
- `prefers-reduced-motion` drops the animation layer down to a plain announcement.

## Testing

```sh
bun test
```

The suite (120 tests) runs the validator and then covers:

- `scripts/validate-data.test.ts` — every validator rule, each against a mutated clone of the
  real dataset, plus the happy-path counts.
- `src/lib/status.test.ts` — acceptance cases from the spec: the first objective on a fresh
  load, multiple objectives unlocking together after Iudex Gundyr + Firelink, routes and
  blocked steps, at-risk → missed deadlines, DLC/optional/hide-completed filters, ending
  availability.
- `src/lib/progress.test.ts` — storage round trips, corrupted storage, id sanitising, counters,
  route switching, export → reset → import round trip.
- `src/lib/search.test.ts`, `src/lib/contrast.test.ts` — search behaviour and theme contrast.
- `src/components/*.test.tsx` and `src/routes/app.test.tsx` — server-rendered component and
  route tests, including a check that no page produces duplicate element ids.

The build guard is the pairing of the two: `bun test` proves the validator rejects bad data,
and `bun run build` refuses to build with it.

## Deployment

`.github/workflows/deploy-pages.yml` builds and deploys on every push to `master` (and on
manual dispatch): Bun install, `bun run build` (validator included), upload `dist/`, then
`actions/deploy-pages`.

**Prerequisites, once per repository** (both are already done for this repository):

1. Pages must be available for the repository. On GitHub Free that means a **public**
   repository; private repositories need GitHub Pro, Team or Enterprise. This repository is
   public (and the site it publishes is public either way — a paid plan only lifts the
   restriction on publishing from a private repository).
2. **Settings → Pages → Source → GitHub Actions.** This is a one-time owner step: the workflow
   token cannot create the Pages site itself (`Resource not accessible by integration`). The
   workflow still runs `actions/configure-pages` with `enablement: true` as a best effort, with
   `continue-on-error` so it cannot fail the build, and the base path comes from `BASE_PATH`
   below rather than from that action.

Until Pages is enabled, the `build` job stays green and only the `deploy` job fails with
"Ensure GitHub Pages has been enabled" — the app is not the problem. After enabling it, re-run
the workflow (`Re-run all jobs` on the last run, or any push).

Pages has no server-side rewrites, so a hard load of a deep link such as
`/Darksouls-3-questie/quests/anri_horace` answers **HTTP 404 carrying the `404.html` shell**, and
the client router then renders the right page. In-app navigation is unaffected; only the status
code of a cold deep-link request reads 404.

GitHub Pages serves this project site under `/Darksouls-3-questie/`, so:

- `vite.config.ts` sets `base` from `BASE_PATH = "/Darksouls-3-questie"` and, at the end of the
  build, copies `dist/index.html` to `dist/404.html` and writes `dist/.nojekyll`. The `404.html`
  copy is what lets the client-side router pick up deep links such as
  `/Darksouls-3-questie/quests/anri_horace`; `.nojekyll` stops Pages' Jekyll step from touching
  the bundle.
- `src/router.tsx` derives the router `basepath` from the same `BASE_URL`, so links work in dev
  (`/`) and in production (the project path) without a code change.

If the repository is renamed, update `BASE_PATH` in `vite.config.ts` and the base path follows
everywhere. (It currently tracks the rename from `Darksoul-3-questie` to `Darksouls-3-questie`.)

**Verifying a deploy**

```sh
bun run build && bun run preview   # production bundle under /Darksouls-3-questie/
ls dist                           # index.html, 404.html, .nojekyll, assets/, favicon.svg
```

- `dist/index.html` must reference `/Darksouls-3-questie/assets/…` (a missing prefix means
  `base` regressed and every asset would 404 on Pages).
- `dist/404.html` must be identical to `dist/index.html`.
- After pushing, `gh run list --repo TrystVar/Darksouls-3-questie` should show both jobs green;
  the deploy job prints the page URL. A `deploy` failure with "Ensure GitHub Pages has been
  enabled" means prerequisite 1 or 2 above is still missing.

## Documentation

- `docs/prompt.md` — the original build prompt with the full specification (§1–§14).
- `docs/mockups/` — Stage 2b design directions and the token sheet (`tokens.md`);
  open `docs/mockups/index.html` in a browser.

Text from the JSON is rendered verbatim (typos and all — that is the verified game wording),
so UI copy written in the components uses typographic quotes and apostrophes while the data
stays untouched.
