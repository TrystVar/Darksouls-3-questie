import { HeadContent, Link, Outlet, createRootRoute } from "@tanstack/react-router";

import { StepActionsProvider } from "../components/StepActions";
import { StoreProvider, store, useTheme } from "../lib/store";
import { ds3 } from "../lib/model";

const NAV = [
  { to: "/", label: "Timeline" },
  { to: "/quests", label: "Quests" },
  { to: "/endings", label: "Endings" },
  { to: "/conflicts", label: "Conflicts" },
  { to: "/settings", label: "Settings" },
] as const;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: `${ds3.meta.title} — quest timeline` },
      {
        name: "description",
        content: "A WoW-style quest log and timeline for every Dark Souls III side quest.",
      },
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
    <StoreProvider>
      <StepActionsProvider>
        <AppFrame />
      </StepActionsProvider>
    </StoreProvider>
  ),
});

function AppFrame() {
  const [theme, setTheme] = useTheme();

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <HeadContent />
      {!store.storageAvailable && (
        <p
          role="status"
          className="bg-amber-900/40 px-4 py-2 text-center text-xs"
          style={{ color: "var(--sev-missable)" }}
        >
          Storage is unavailable — your progress will not persist after this session.
        </p>
      )}
      <header className="sticky top-0 z-30 border-b border-hairline bg-bg/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-2 overflow-x-auto px-4 py-2">
          <Link to="/" className="mr-2 whitespace-nowrap font-semibold">
            DS3 <span className="text-gold">Questie</span>
          </Link>
          <nav aria-label="Main" className="flex flex-1 gap-1">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="tap flex items-center whitespace-nowrap rounded-lg px-3 text-sm text-muted"
                activeProps={{ className: "tap flex items-center whitespace-nowrap rounded-lg px-3 text-sm", "aria-current": "page", style: { color: "var(--ember)" } }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            className="tap shrink-0 rounded-lg border border-edge px-3 text-sm"
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <span aria-hidden="true">{theme === "dark" ? "☾" : "☀"}</span>
          </button>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-8 border-t border-hairline px-4 py-4 text-center text-xs text-faint">
        <p>
          {ds3.meta.title} · data v{ds3.meta.version} ·{" "}
          <Link to="/conflicts" className="underline underline-offset-2">
            Conflicts index
          </Link>
        </p>
      </footer>
    </div>
  );
}
