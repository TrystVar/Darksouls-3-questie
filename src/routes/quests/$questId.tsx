import { createFileRoute } from "@tanstack/react-router";

import { StubPage } from "../../components/StubPage";

export const Route = createFileRoute("/quests/$questId")({
  component: () => <StubPage title="Quest" issue="issue #15" />,
});
