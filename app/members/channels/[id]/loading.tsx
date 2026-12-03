/** Shown in the content area while a channel loads; the channel list stays put. */
export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="flex h-[calc(100dvh-12rem)] min-h-[26rem] animate-pulse flex-col border border-rsc-line bg-rsc-surface"
    >
      <span className="sr-only">Loading…</span>
      <div className="h-18 border-b border-rsc-line" />
      <div className="flex-1 space-y-5 p-5">
        <div className="h-4 w-2/3 bg-rsc-raised" />
        <div className="h-4 w-1/2 bg-rsc-raised" />
        <div className="h-4 w-3/5 bg-rsc-raised" />
      </div>
      <div className="h-17 border-t border-rsc-line" />
    </div>
  );
}
