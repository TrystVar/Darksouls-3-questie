# Build prompt: Dark Souls III Quest Timeline (paste into Vibe)

You are building the Dark Souls III side-quest timeline website in this repo. The full
spec is in `JSON-Data/AGENT_INSTRUCTIONS.md` — read it first. The work is broken into
GitHub issues on this repo (stages 1–6 + 2b mockups); list them with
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
| 2b: Mockups | #26–#30 | UI mockups (human/design task — if no mockups exist, proceed with the spec in AGENT_INSTRUCTIONS.md §10/§12 and note it) |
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

## Key spec points (details in AGENT_INSTRUCTIONS.md)

- Conflicts and missable/deadline items render **inline on the step card in the timeline**
  (expandable panel), plus a "Missable now" and "Warnings" strip at the top of the
  timeline. The Conflicts page is only a secondary index.
- Progress persists in `localStorage` under `ds3-quest-progress-v1`.
- Dark theme default, light option; min 44×44px tap targets; keyboard accessible.
- Stack: Vite + React + TypeScript + Tailwind, static build, deploys to GitHub Pages.
