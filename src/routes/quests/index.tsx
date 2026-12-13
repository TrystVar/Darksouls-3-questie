import { createFileRoute } from "@tanstack/react-router";

import { StubPage } from "../../components/StubPage";

export const Route = createFileRoute("/quests/")({
  component: () => <StubPage title="Quest log" issue="issue #15" />,
});
