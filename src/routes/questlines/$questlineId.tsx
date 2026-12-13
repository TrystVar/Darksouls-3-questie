import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { questlines } from "../../data/questlines";
import type { Questline } from "../../data/questlines";

const findQuestline = (id: string): Questline | undefined =>
  questlines.find((questline) => questline.id === id);

export const Route = createFileRoute("/questlines/$questlineId")({
  // Static data, so the lookup runs per navigation with no fetching.
  beforeLoad: ({ params }) => {
    if (findQuestline(params.questlineId) === undefined) {
      throw notFound();
    }
  },
  head: ({ match }) => {
    const questline = findQuestline(match.params.questlineId);
    return {
      meta: [{ title: `${questline?.name ?? "Questline"} — Darksoul 3 Questie` }],
    };
  },
  component: QuestlinePage,
});

function QuestlinePage() {
  const { questlineId } = Route.useParams();
  const questline = findQuestline(questlineId)!;

  // The checklist is the site's one piece of state: per-questline, kept in localStorage.
  const storageKey = `questie:done:${questline.id}`;
  const [done, setDone] = useState<ReadonlySet<number>>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(storageKey) ?? "[]"
      ) as number[];
      return new Set(saved);
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify([...done]));
  }, [storageKey, done]);

  const toggle = (index: number) => {
    setDone((previous) => {
      const next = new Set(previous);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const completed = done.size;
  const total = questline.steps.length;

  return (
    <div className="mx-auto max-w-3xl p-8">
      <Link to="/" className="text-sm text-neutral-400 underline underline-offset-4">
        ← All questlines
      </Link>

      <h1 className="mt-4 text-3xl font-semibold">{questline.name}</h1>
      <p className="mt-1 text-neutral-400">{questline.title}</p>
      <p className="mt-1 text-sm text-neutral-500">
        {questline.area} · {completed}/{total} done
      </p>

      <ol className="mt-6 space-y-2">
        {questline.steps.map((step, index) => {
          const isDone = done.has(index);
          return (
            <li key={index}>
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors ${
                  isDone
                    ? "border-neutral-700 bg-neutral-900 text-neutral-500"
                    : "border-neutral-800 hover:border-neutral-600"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isDone}
                  onChange={() => toggle(index)}
                  className="mt-1 size-4 accent-amber-500"
                />
                <span>
                  <span className={isDone ? "line-through" : undefined}>
                    {step.text}
                  </span>
                  <span className="mt-1 block text-xs text-neutral-500">
                    {step.location}
                    {step.optional ? " · optional" : ""}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
