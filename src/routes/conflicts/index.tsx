import { createFileRoute } from "@tanstack/react-router";

import { StubPage } from "../../components/StubPage";

export const Route = createFileRoute("/conflicts/")({
  component: () => <StubPage title="Conflicts" issue="issue #17" />,
});
