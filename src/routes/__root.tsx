import { HeadContent, Outlet, createRootRoute } from "@tanstack/react-router";

const SITE_NAME = "Darksoul 3 Questie";
const SITE_DESCRIPTION =
  "Dark Souls 3 NPC questlines, tracked step by step. Static data, no backend.";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: SITE_NAME },
      { name: "description", content: SITE_DESCRIPTION },
    ],
    links: [
      {
        rel: "icon",
        type: "image/svg+xml",
        href: `${import.meta.env.BASE_URL}favicon.svg`,
      },
    ],
  }),
  component: () => (
    <main className="min-h-screen bg-neutral-950 text-neutral-200">
      <HeadContent />
      <Outlet />
    </main>
  ),
});
