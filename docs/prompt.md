# Build prompt: Dark Souls III Quest Timeline (paste into Vibe)

You are building the Dark Souls III side-quest timeline website in this repo. The full
spec is included inline in this file (the "Full specification" section at the bottom,
sections 1–14) — you do not need to read any other file to get it. The work is broken
into GitHub issues on this repo (stages 1–6 + 2b mockups); list them with
`gh issue list --repo TrystVar/Darksoul-3-questie --state all`.

## How to work (stage-agnostic — safe to run at any point)

1. **Assess first.** Check which stages are already done by looking at the actual files
   and tests, not just issue state: does `src/data/ds3_quests.json` exist? Does
   `src/lib/model.ts` exist? Does `bun run check` pass? Does `bun test` pass? Skip
   anything that is already implemented and verified.
2. **Work in stage order** (1 → 2 → 2b → 3 → 4 → 5 → 6). Never start a later stage
   before the earlier one is done and passing.
3. **The JSON is the single source of truth.** Never invent quests, steps, or content.
   Render from the JSON at build time.
4. **Verify as you go:** `bun run check`, `bun test`, `bun run build` must pass after
   each stage.
5. **Commit after each stage** on the current branch.

## Stage map (with issue numbers)

| Stage | Issues | What it is |
|---|---|---|
| 1: Foundation | #1–#4 | Copy JSON into app, types, indexes, data validator wired into build |
| 2: Logic | #5–#9 | Progress state (localStorage), status/availability/route/deadline logic |
| 2b: Mockups | #26–#30 | UI mockups (human/design task — if no mockups exist, proceed with the spec in §10/§12 below and note it) |
| 3: UI | #10–#19 | StepCard, Do-now panel, Timeline (with inline Missable/Warnings strips), route selector, deadline dialog, Quest log, Endings, Conflicts index, Settings, search/footer |
| 4: Polish | #20–#21 | Accessibility/theming, performance |
| 5: Tests | #22 | Validator tests + core behavior tests (`bun test` green) |
| 6: Docs | #24–#25 | README + verify GitHub Pages deployment |

## ⏸️ Pause checkpoints — stop and resume here

After each checkpoint, stop working, print a short summary of what was done and what
remains, and end your turn so the session can be resumed fresh. Do not continue past a
checkpoint in the same run.

- **⏸️ Checkpoint A — after Stage 1 (Foundation).** Small stage (~4 issues), but everything
  else depends on it. Verify `bun run build` fails on broken data before pausing.
- **⏸️ Checkpoint B — after Stage 2 (Logic).** Medium stage (~5 issues, lots of pure logic
  + unit tests). Verify `bun test` covers availability/routes/deadlines before pausing.
- **⏸️ Checkpoint C — mid Stage 3, after issues #10–#14** (StepCard, Do-now, Timeline,
  route selector, deadline dialog — the core of the app). This is the largest stage, so
  split it: pause here, then resume for #15–#19 (secondary pages).
- **⏸️ Checkpoint D — after Stage 3 (UI) is fully done** (all of #10–#19). Verify the app
  runs with `bun run dev` and the timeline renders all 19 chapters.
- **⏸️ Checkpoint E — after Stage 4 (Polish).** Then run Stage 5 (tests) and Stage 6
  (docs/deploy) — these are small and can usually finish in one final run.

## Key spec points (details in the full spec below)

- Conflicts and missable/deadline items render **inline on the step card in the timeline**
  (expandable panel), plus a "Missable now" and "Warnings" strip at the top of the
  timeline. The Conflicts page is only a secondary index.
- Progress persists in `localStorage` under `ds3-quest-progress-v1`.
- Dark theme default, light option; min 44×44px tap targets; keyboard accessible.
- Stack: Vite + React + TypeScript + Tailwind, static build, deploys to GitHub Pages.

---

# Full specification (inline copy of `JSON-Data/AGENT_INSTRUCTIONS.md` — single source of truth for the build spec)

# Agent Instructions: Build the Dark Souls III Quest Timeline Website

You are given `ds3_quests.json`. Build a website from it. The site is a **WoW-style quest log and timeline**: while playing, the user scrolls down a timeline, ticks off steps in the order they can be done, and always sees which objectives are currently available.

**The JSON is the single source of truth.** Do not invent quests, steps, bosses, conflicts or locations. Do not hand-copy content into components; render it from the JSON at build time.

---

## 1. Goals and non-goals

**Goals**
- A vertical timeline of the whole game, grouped by area (chapter), ordered by progression.
- A "Current objectives" panel showing every step the player can do right now.
- Per-user progress that persists (checkboxes, chosen routes, settings).
- Clear warnings for missable steps, exclusive choices and fatal mistakes.
- Filtering by character, quest, and optional/DLC content.
- Works well on a phone held next to a game controller (large tap targets, one-handed).

**Non-goals**
- No accounts, no backend, no database. Static site only.
- No game screenshots, art or logos (text and simple icons only).
- No new gameplay content beyond what the JSON contains.

---

## 2. Recommended stack

Any static-site stack is fine. Default recommendation:

- Vite + React + TypeScript, with Tailwind CSS (or plain CSS modules).
- Import the JSON at build time (`import data from "./data/ds3_quests.json"`), so the site works offline and needs no fetch.
- Persist progress in `localStorage` (this is a normal website, so storage is available).
- No router needed beyond a few hash routes: `#/timeline`, `#/quests`, `#/endings`, `#/conflicts`, `#/settings`.

Suggested layout:

```
/data/ds3_quests.json          (copied unchanged)
/scripts/validate-data.ts      (see section 9)
/src/lib/model.ts              (types + indexes)
/src/lib/status.ts             (availability / missable logic)
/src/lib/progress.ts           (localStorage state)
/src/components/...            (Timeline, StepCard, ObjectivesPanel, ...)
```

---

## 3. Data model (what is in the JSON)

Top-level keys: `meta`, `chapters`, `characters`, `quests`, `route_groups`, `conflicts`, `steps`, `endings`.

### `steps[]` (the core)
| field | meaning |
|---|---|
| `id` | unique, e.g. `boss.abyss_watchers`, `yoel_yuria.02` |
| `order` | unique integer; the global timeline order. **Always sort by this.** |
| `chapter` | chapter id |
| `quest` | quest id (`main_path` holds area-reach and boss steps) |
| `character` | optional character id |
| `type` | one of `meta.step_types` (see section 5) |
| `text` | the instruction to display |
| `requires` | optional array of step ids that must be complete first |
| `optional` | optional boolean |
| `route` | optional route-option id (see section 6) |
| `warning` | optional extra caution text |
| `confidence` | optional `"medium"` or `"low"`: detail not fully verified |
| `conflicts` | optional array of conflict ids |
| `count` | optional integer: step is completed N times (e.g. 5 level-ups) |
| `deadline` | optional `{before: stepId, reason}`: do this before that step is completed |
| `boss` | optional `{name, optional?}` on boss steps |
| `reward` | optional text |
| `location` | not populated in v1.0.0; render if present, ignore if absent |

### Other collections
- `chapters[]`: `{id, order, name, kind, note}` where `kind` is `main`, `optional` or `dlc`.
- `characters[]`: `{id, name, quests[]}`.
- `quests[]`: `{id, title, category, summary, characters[], optional, first_chapter, step_ids[], conflicts[]}`; `category` is `main`, `npc` or `dlc`.
- `route_groups[]`: `{id, label, options[{id,label}], decision_step, exclusive}`.
- `conflicts[]`: `{id, severity, title, description, affects[], resolution, confidence?}`; `severity` is `fatal`, `missable`, `exclusive` or `warning` (legend in `meta.severities`).
- `endings[]`: `{id, label, name, requirements, steps[], excludes?, conflicts?}`.

Treat unknown fields and unknown `type` values gracefully (generic icon, show text). Read `meta.version`; support `1.x` and show the version in the footer.

---

## 4. Build the indexes first

On load, build these maps once:

- `stepById`, `questById`, `characterById`, `chapterById`, `conflictById`
- `stepsByChapter` (sorted by `order`), `stepsByQuest`, `stepsByCharacter`
- `routeToGroup`: for every `route_groups[].options[].id` map to its group id
- `dependents`: reverse of `requires` (step id to steps that need it)
- `deadlineTargets`: step id to steps whose `deadline.before` is that id

---

## 5. Step types and how to render them

Each step is a card with a checkbox, an icon for its `type`, the `text`, and badges.

| type | icon/label idea | notes |
|---|---|---|
| `reach` | map pin / "Travel" | reaching an area or bonfire |
| `talk` | speech bubble | |
| `collect` | bag | |
| `give` / `buy` | hand / coin | |
| `use` | key | |
| `kill` | sword | |
| `boss` | skull, larger card | show `boss.name`; badge "Optional" if `boss.optional` |
| `summon` | sign | |
| `reload` | refresh | "Reload the area" |
| `choice` | fork | opens a route selector (section 6) |
| `checkpoint` | flag | a "make sure X is done" gate |
| `reward` | gift | |
| `info` | info circle | no checkbox required, auto-complete OK |
| `ending` | star | see endings (section 8) |

Badges to show when present: Optional, Route name, `reward`, `count` progress ("2/5"), confidence ("Unverified detail" for `medium` and `low`, with a tooltip explaining the detail was not fully verified), and the character name.

**Counted steps** (`count`): show a counter with +/- buttons. The step is complete when the counter reaches `count`. Store the counter in progress state.

---

## 6. Routes (branches)

Some steps carry a `route` id. `route_groups` define which options are mutually exclusive.

Groups in v1.0.0:
- `anri_routes`: `anri_route_1` (marry, enables Ending D) vs `anri_route_2` (kill Aldrich together).
- `irina_routes`: `irina_holy` (default) vs `irina_dark`.
- `heysel_vs_sirris`: `heysel` vs `sirris`. Only `heysel` has tagged steps; `sirris` steps are untagged.
- `ending_choice`: `ending_a` to `ending_d`.

Rules:
1. Store `selectedRoute[groupId]` in progress state.
2. A step is **visible** if it has no `route`, or its `route` equals the selected option of its group.
3. Defaults: `irina_routes` = `irina_holy`; `heysel_vs_sirris` = `sirris` (Heysel steps hidden); `anri_routes` = unset; `ending_choice` = unset.
4. While a group is unset, hide its routed steps and show a "Route not chosen yet" placeholder where the group's `decision_step` sits.
5. The `decision_step` (a `choice` step, or for `irina_routes`/`heysel_vs_sirris` a normal routed step) gets a route selector UI (radio buttons or segmented control) showing each option's `label`. Changing a selection must show a confirmation if any step from the previously selected route is already completed.
6. Also expose every route group in Settings so the user can switch defaults.
7. When a user picks a route, show the conflicts listed on the relevant steps (for example `anri_routes` explains that the options exclude each other).

**Blocked steps:** if a visible step `requires` a step that is hidden because its route is not selected, the requirement can never be met. Mark the step "Blocked: needs <route label>" and do not offer it as an objective. Example: `ending.d` requires Anri Route 1 steps, so it is blocked when Route 2 is chosen.

---

## 7. Availability, objectives and missable logic

Write this as pure functions in `status.ts` with unit tests.

```
isDone(step)      = progress.done[step.id] (or counter >= step.count)
isVisible(step)   = see section 6, plus settings filters (section 10)
isBlocked(step)   = any required step is hidden by route
isAvailable(step) = isVisible && !isDone && !isBlocked && every requires is done
```

**Current objectives** = all steps where `isAvailable` is true, sorted by `order`.
- Show them in a sticky panel at the top ("Do now").
- Group by chapter. Cap the visible list (about 12) with a "Show all" expander.
- Multiple objectives at once is expected and correct.
- Any objective that is `at-risk` or carries conflicts is pinned to the top of the Do now panel with its warning badge, so missable content is never buried.

**Locked steps** (not available, not blocked): render dimmed in the timeline with a small "Needs: <text of first unmet requirement>" line. Tapping it scrolls to the requirement.

**Deadlines** (`deadline: {before, reason}`) — missable steps are surfaced **inline in the timeline**, not on a separate page:
- Status `at-risk`: this step is incomplete and the `before` step is not complete. Show an amber badge on the step card: "Do before: <name of the before step>" plus `reason`. The card also gets an expandable inline warning panel with the full `reason` text.
- Status `missed`: this step is incomplete and the `before` step IS complete. Show a red badge with the `reason`, plus an inline red warning banner directly under the card. Do not hide the step; the user may still try, but warn prominently.
- Both `at-risk` and `missed` steps appear in a **"Missable now" strip at the top of the timeline** (above the chapters), so the player sees every at-risk/missed item without scrolling. Tapping a strip entry scrolls to that step in the timeline.
- When the user ticks a step that is the `before` target of any incomplete deadline step, show a confirmation dialog listing those steps and their reasons ("Completing this may lock you out of: ..."). The user can still confirm.

**Chapter progress:** per chapter, show completed / total of visible non-optional steps (optional steps counted separately).

**Quest and character progress:** same calculation over `quest.step_ids`.

---

## 8. Conflicts and endings

**Conflicts** (`conflicts[]`, referenced by `step.conflicts`, `quest.conflicts`) — displayed **inline within the timeline**, not behind a drawer:
- On each step with conflicts, show colored chips by severity: `fatal` red, `missable` amber, `exclusive` purple, `warning` blue.
- Tapping a chip **expands an inline panel directly on the step card inside the timeline** showing `title`, `description`, `resolution`, and links to the affected quests (`affects`). No modal, no separate drawer — the detail opens in place so the player keeps their scroll position.
- Steps with `fatal` or `exclusive` conflicts also appear in a **"Warnings" strip at the top of the timeline** (alongside the Missable strip), linking down to the step.
- Keep a Conflicts page as a **reference index** grouped by severity with search; each entry links to the steps that reference it. It is secondary — the primary conflict display is inline in the timeline.
- If a conflict has `confidence` (low/medium), show an "unverified" note inside the inline panel.

**Endings** (`endings[]`, steps with `type: "ending"`, and the `ending_choice` route group):
- Build an Endings page with one card per ending: `label`, `name`, `requirements`.
- For each ending, show a live checklist: the steps in `endings[].steps` plus their transitive `requires` (restricted to visible steps), with completion state.
- If the user has selected a route listed in `endings[].excludes`, mark the ending "Unavailable with your current routes" and say which route to change.
- Show conflict chips from `endings[].conflicts`.
- The "Ending A/B/C/D" labels are the canonical names; keep them.

---

## 9. Data validation (build step)

Create `scripts/validate-data.ts` and run it in `npm run build` and in tests. Fail the build on any error:

1. All `steps[].id` are unique; all `order` values unique.
2. Every `requires` id exists AND its `order` is lower than the dependent step's `order`.
3. Every `deadline.before` exists.
4. Every `chapter`, `quest`, `character`, `conflicts[]` reference exists.
5. Every `route` value belongs to some `route_groups[].options[].id`; every `decision_step` exists.
6. Every `quests[].step_ids` and `endings[].steps` entry exists.
7. No dependency cycles.
8. `steps[].type` is in `meta.step_types` (warn, do not fail).

Print a summary: counts of steps, quests, conflicts, steps with `confidence` flags.

---

## 10. Pages and UI specification

### Timeline (`#/timeline`, the home page)
- Top: **Do now** panel (section 7) and a progress bar for the whole game.
- Directly under the Do now panel: a **"Missable now" strip** listing every visible at-risk/missed step (section 7) and a **"Warnings" strip** listing every visible step with `fatal`/`exclusive` conflicts (section 8). Each entry links to the step in the timeline. Both strips are collapsible and hidden when empty.
- Below: chapters in `chapters[].order`; each chapter is a collapsible section with its `name`, `note`, a `kind` badge (Optional or DLC for those chapters), and its progress.
- Inside a chapter: steps sorted by `order`, rendered as cards with a vertical timeline line. Boss steps are visually larger.
- Conflict and deadline details render **inline on the step card** (expandable panel under the card) — see sections 7 and 8. No drawer or modal for viewing conflict/missable details.
- Mark the first incomplete chapter as "You are here" and auto-scroll to it on load (smooth, user can disable in Settings).
- A "Jump to current" floating button.
- Keyboard: `j`/`k` next/previous step, `space` toggles complete.

### Quest log (`#/quests`)
- Left: quests grouped by category (Main path, NPC quests, DLC), each with progress.
- Right: the selected quest's steps in `order`, same card component.
- Filter chips by character (`characters[]`). A step with a `character` shows that character's name.

### Filters and settings (`#/settings`, also a quick filter bar on the timeline)
- Include DLC (default off).
- Include optional content (default on).
- Hide completed steps (default off).
- Show unverified details (default on).
- Route defaults (section 6).
- Auto-scroll to current (default on).
- Reset progress (with confirmation) and Export/Import progress as a JSON file.

### Search
- Global search over `text`, `character` names, quest titles and boss names; results link to the step in the timeline.

### Footer
- `meta.title`, `meta.version`, a link to the Conflicts page, and a "Sources and unverified details" section listing `meta.sources` and `meta.notes`.

---

## 11. Progress state

```ts
type Progress = {
  v: 1;
  done: Record<string, true>;          // step id -> completed
  counters: Record<string, number>;    // step id -> current count
  routes: Record<string, string>;      // group id -> selected option id
  settings: { includeDlc: boolean; includeOptional: boolean; hideCompleted: boolean; showUnverified: boolean; autoScroll: boolean };
};
```

- Key: `ds3-quest-progress-v1`. Write on every change (debounced about 200ms). Wrap all reads and writes in try/catch; if storage is unavailable, keep state in memory and show a small notice.
- Never trust stored ids: on load, drop ids that no longer exist in the JSON (data may be updated).
- Export/Import: download/upload the same object as a `.json` file; validate before applying.

---

## 12. Visual and accessibility requirements

- Dark theme by default with a light option; follow `prefers-color-scheme` on first load.
- Colors are tokens (CSS variables). Severity and state colors must also be conveyed by icon/text, never color alone.
- Minimum tap target 44x44px. Checkbox is the primary control and must be reachable with one thumb.
- All interactive elements keyboard accessible with visible focus; dialogs trap focus; announce state changes to screen readers (`aria-live` for the Do now panel).
- Fast: render chapters lazily (collapsed chapters do not render their cards until opened).
- Typographic punctuation in UI copy you write yourself (use typographic apostrophes and quotes). Do not alter text from the JSON.

---

## 13. Acceptance tests (must pass)

1. Fresh load, nothing completed: Do now shows the first steps (starting at `reach.cemetery_of_ash`). Steps with unmet `requires` are dimmed.
2. Completing `boss.iudex_gundyr` then `reach.firelink_shrine` makes the Hawkwood and High Wall objectives appear together (multiple objectives at once).
3. Complete `boss.abyss_watchers` while `yoel_yuria.02` is not done: that step turns red ("missed") and a confirmation dialog appeared before the tick.
4. Choose Anri Route 1: steps with `route: "anri_route_2"` disappear; Route 1 steps appear. Switching routes after progress shows a confirmation.
5. With Anri Route 2 selected, `ending.d` shows as blocked/unavailable, and the Endings page explains why.
6. `yoel_yuria.02` (count 5) shows a counter; it completes only at 5/5 and persists after reload.
7. Defaults: Heysel steps are hidden; enabling the Heysel option in Settings shows them with the `heysel_exclusive` conflict chip.
8. "Include DLC" off hides the three DLC chapters and their steps; on shows them in order after `untended_graves`.
9. Steps with `confidence` set show the "Unverified detail" badge; turning off "Show unverified details" hides the badge.
10. Export, reset, import round-trips the exact progress.
11. `npm run build` fails if you introduce a `requires` pointing to a later step (validator).

---

## 14. Delivery checklist for the agent

1. Scaffold the project and copy `ds3_quests.json` into `/data` unchanged.
2. Implement types, indexes and `validate-data` first; run it against the file.
3. Implement `status.ts` with unit tests for availability, blocked, deadlines and routes.
4. Build the StepCard, Do now panel, Timeline page, then Quest log, Endings, Conflicts, Settings.
5. Run the acceptance tests above (automate 1 to 6 and 10 to 11 as unit/e2e tests).
6. Write a short `README.md`: how to run, how to update the data file, how the validator works.
7. If the JSON changes later, only the data file and (if the schema changes) the types and validator should need edits.
