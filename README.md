# Darksoul 3 Questie

A frontend-only Dark Souls 3 NPC questline tracker. Static data, no backend, deployed to
GitHub Pages as a fully static bundle.

- **Stack:** Vite · TanStack Router (file-based routes) · React 19 · Tailwind CSS 4
- **Data:** bundled at build time from `src/data/questlines.ts` — edit that file to change the site
- **Checklist progress** is kept per questline in the browser's localStorage

## Develop

```sh
bun install
bun run dev        # dev server
bun run build      # static build in dist/
bun run check      # typecheck
bun test           # data tests
```

## Deploy (GitHub Pages)

The site builds to plain static files in `dist/` and deploys through
[`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) on every push to
`master`. One-time setup in the repository settings: **Settings → Pages → Source → GitHub Actions**.

Because GitHub Pages serves project sites under `/<repo>/`, the build carries that base path:

- `vite.config.ts` — `BASE_PATH` (also copies `index.html` to `404.html` and adds `.nojekyll`,
  so deep links like `/Darksoul-3-questie/questlines/anri-of-astora` reach the router)
- `src/router.tsx` — reads the same base path for the router's `basepath`

If the repository is renamed, update `BASE_PATH` in `vite.config.ts`.
