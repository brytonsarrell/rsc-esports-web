import Link from "next/link";
import { cn } from "@/lib/utils";

export function TeamFilter({
  base,
  teams,
  active,
}: {
  base: string;
  teams: { slug: string; name: string }[];
  active: string | null;
}) {
  const item = (href: string, label: string, isActive: boolean) => (
    <Link
      key={href}
      href={href}
      aria-current={isActive ? "true" : undefined}
      className={cn(
        "border px-3 py-1.5 text-sm font-semibold transition-colors",
        isActive
          ? "border-rsc-purple bg-rsc-purple text-white"
          : "border-rsc-line text-rsc-silver hover:border-rsc-silver hover:text-white",
      )}
    >
      {label}
    </Link>
  );
  return (
    <div
      role="group"
      aria-label="Filter by team"
      className="mb-6 flex flex-wrap items-center gap-2"
    >
      <span className="mr-1 text-xs font-semibold tracking-wider text-rsc-muted uppercase">
        Team
      </span>
      {item(base, "All teams", !active)}
      {teams.map((t) => item(`${base}?team=${t.slug}`, t.name, active === t.slug))}
    </div>
  );
}
