export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="border border-dashed border-rsc-line px-6 py-10 text-center">
      <p className="font-display text-xl tracking-wide uppercase">{title}</p>
      {children && <div className="mt-2 text-sm text-rsc-muted">{children}</div>}
    </div>
  );
}
