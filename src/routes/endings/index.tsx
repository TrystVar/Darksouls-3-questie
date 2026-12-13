import { createFileRoute } from "@tanstack/react-router";

import { StubPage } from "../../components/StubPage";

export const Route = createFileRoute("/endings/")({
  component: () => <StubPage title="Endings" issue="issue #16" />,
});
