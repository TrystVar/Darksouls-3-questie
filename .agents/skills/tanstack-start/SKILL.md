---
name: tanstack-start
description: Use when adding or changing pages, layouts, data loading or styles in this app's web frontend, a static Vite SPA with TanStack Router and Tailwind CSS deployed to GitHub Pages.
---

# Static web app (Vite SPA)

This is a frontend-only site: a Vite SPA on React 19 with TanStack Router (file-based routes)
and Tailwind CSS 4. There is no backend; all data is bundled statically from `src/data/`, and
the build targets GitHub Pages under the repository's base path.

## Where things live

| Path | What |
| --- | --- |
| `src/routes/` | One file per route; the file path is the URL. `__root.tsx` holds the head tags and page frame, `index.tsx` is `/`. |
| `src/routeTree.gen.ts` | The route tree `@tanstack/router-plugin` writes. It is gitignored; `bun run dev` / `bun run build` regenerate it. |
| `src/router.tsx` | Creates the router, with `basepath` from Vite's base. |
| `src/data/` | The static dataset. Edit these modules to change site content; no fetching layer. |
| `src/index.css` | The Tailwind entry point and global styles. |
| `index.html` | The SPA shell; mounts `src/main.tsx`. |
| `vite.config.ts` | `BASE_PATH` (the GitHub Pages project path), plus the plugin that copies `index.html` to `404.html` and adds `.nojekyll` so deep links work on Pages. |

## Add a page

Create a file under `src/routes/`. `src/routes/reports/index.tsx` serves `/reports` and
`src/routes/reports/$reportId.tsx` serves `/reports/<id>`:

```tsx
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/reports/$reportId")({
  component: Report,
});

function Report() {
  const { reportId } = Route.useParams();
  return <h1 className="text-2xl font-semibold">Report {reportId}</h1>;
}
```

Link between pages with `<Link to="/reports/$reportId" params={{ reportId }}>`, which
type-checks the path and its params. Set a page title through the route's `head` option.

## Load data

Data is static — import it directly from `src/data/`. For a per-page lookup (params to data),
throw `notFound()` from a `beforeLoad` when the lookup misses, as
`src/routes/questlines/$questlineId.tsx` does.

## Run and check

- `bun run dev` serves the SPA on the base path.
- `bun run build` builds `dist/`, including the `404.html` and `.nojekyll` GitHub Pages files.
- `bun run check` typechecks; `bun test` runs the data tests.
