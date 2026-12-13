import { createRouter } from "@tanstack/react-router";

import { NotFound } from "./not-found";
import { routeTree } from "./routeTree.gen";

// Vite's base is the GitHub Pages project path (`/Darksouls-3-questie/`); the router wants it
// without the trailing slash. In dev the base is `/`.
const basepath = import.meta.env.BASE_URL.replace(/\/+$/, "") || "/";

export const router = createRouter({
  routeTree,
  basepath,
  defaultNotFoundComponent: NotFound,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
