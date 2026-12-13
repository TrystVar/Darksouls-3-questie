import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";

import { questlines } from "../data/questlines";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="text-3xl font-semibold">Darksoul 3 Questie</h1>
      <p className="mt-2 text-neutral-400">
        Dark Souls 3 NPC questlines, tracked step by step. All data is bundled
        with the site — no backend, no wiki-diving.
      </p>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {questlines.map((questline) => (
          <li key={questline.id}>
            <Link
              to="/questlines/$questlineId"
              params={{ questlineId: questline.id }}
              className="block h-full rounded-lg border border-neutral-800 p-4 transition-colors hover:border-neutral-500"
            >
              <h2 className="font-semibold">{questline.name}</h2>
              <p className="mt-1 text-sm text-neutral-400">{questline.title}</p>
              <p className="mt-3 text-xs text-neutral-500">
                {questline.steps.length} steps · {questline.area}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
