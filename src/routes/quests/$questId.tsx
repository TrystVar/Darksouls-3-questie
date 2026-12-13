/**
 * Quest detail deep link: /quests/<quest id>. Renders the same QuestDetail the
 * quest log shows on the right, with a back link. Unknown ids 404.
 */
import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { QuestDetail } from "../../components/QuestDetail";
import { idx } from "../../lib/model";

export const Route = createFileRoute("/quests/$questId")({
  beforeLoad: ({ params }) => {
    if (!idx.questById.has(params.questId)) throw notFound();
  },
  head: ({ params }) => ({
    meta: [
      {
        title: `${idx.questById.get(params.questId)?.title ?? "Quest"} — quest log`,
      },
    ],
  }),
  component: QuestPage,
});

function QuestPage() {
  const { questId } = Route.useParams();
  const quest = idx.questById.get(questId)!;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6">
      <p>
        <Link to="/quests" className="text-sm text-muted underline underline-offset-2">
          ← Back to the quest log
        </Link>
      </p>
      <QuestDetail quest={quest} />
    </div>
  );
}
