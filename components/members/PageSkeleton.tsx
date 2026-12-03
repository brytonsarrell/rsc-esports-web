/** Shared skeleton shown instantly while a members page streams in. */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="animate-pulse space-y-6">
      <span className="sr-only">Loading…</span>
      <div className="h-10 w-64 bg-rsc-surface" />
      <div className="h-4 w-96 max-w-full bg-rsc-surface" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-40 bg-rsc-surface" />
        <div className="h-40 bg-rsc-surface" />
      </div>
    </div>
  );
}
