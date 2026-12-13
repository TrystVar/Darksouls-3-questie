import { HeadContent, Link, Outlet, createRootRoute, useNavigate } from "@tanstack/react-router";

import { GlobalSearch } from "../components/GlobalSearch";
import { StepActionsProvider } from "../components/StepActions";
import { StoreProvider, store, useTheme } from "../lib/store";
import { ds3 } from "../lib/model";
import type { Step } from "../lib/model";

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
  const navigate = useNavigate();
  const goToStep = (step: Step) => {
    void navigate({ to: "/", search: { step: step.id } });
  };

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
        <div className="mx-auto flex w-full max-w-5xl items-center gap-2 px-4 py-2">
          <Link to="/" className="mr-2 shrink-0 whitespace-nowrap font-semibold">
            DS3 <span className="text-gold">Questie</span>
          </Link>
          <nav aria-label="Main" className="flex gap-1">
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
          <GlobalSearch onGoTo={goToStep} />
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

      <footer className="mt-8 border-t border-hairline px-4 py-4 text-xs text-faint">
        <p className="text-center">
          {ds3.meta.title} · data v{ds3.meta.version} ·{" "}
          <Link to="/conflicts" className="underline underline-offset-2">
            Conflicts index
          </Link>
        </p>
        <details className="mx-auto mt-2 max-w-3xl">
          <summary className="cursor-pointer">Sources and unverified details</summary>
          <div className="mt-2 space-y-2">
            <div>
              <p className="font-semibold uppercase tracking-wider">Sources</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {ds3.meta.sources.map((source) => (
                  <li key={source}>{source}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wider">Notes</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {ds3.meta.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          </div>
        </details>
      </footer>
    </div>
  );
}
