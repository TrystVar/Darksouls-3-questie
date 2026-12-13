/**
 * Placeholder for pages that are built later in Stage 3 (#15–#18). Every stub
 * is replaced by its real page; this component exists only so navigation and
 * deep links work between checkpoints.
 */
export function StubPage({ title, issue }: { title: string; issue: string }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mt-3 text-sm text-muted">
        This page is built in the next work session ({issue}).
      </p>
    </div>
  );
}
