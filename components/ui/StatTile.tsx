import { cn, formatNumber } from "@/lib/utils";

export function StatTile({
  label,
  value,
  className,
}: {
  label: string;
  value: number | null;
  className?: string;
}) {
  return (
    <div className={cn("border-l-2 border-rsc-purple py-1 pl-5", className)}>
      <p className="font-display text-5xl leading-none font-bold tabular-nums sm:text-6xl">
        {formatNumber(value)}
      </p>
      <p className="mt-2 text-sm font-medium tracking-wider text-rsc-silver uppercase">{label}</p>
    </div>
  );
}
