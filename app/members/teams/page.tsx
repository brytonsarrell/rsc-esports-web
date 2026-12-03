import Link from "next/link";
import { PageHeader } from "@/components/members/PageHeader";
import { TeamLogo } from "@/components/members/TeamLogo";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { requireMember } from "@/lib/auth/viewer";
import { signedUrls } from "@/lib/data/storage";
import { formatRecord, getRecords, getTeams } from "@/lib/data/teams";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Teams" };

export default async function TeamsPage() {
  await requireMember();
  const [teams, records, supabase] = await Promise.all([getTeams(), getRecords(), createClient()]);
  const logos = await signedUrls(
    supabase,
    "team-logos",
    teams.map((t) => t.logo_path),
  );

  const byDivision = new Map<string, typeof teams>();
  for (const t of [...teams].sort((a, b) => (a.divisions?.sort ?? 0) - (b.divisions?.sort ?? 0))) {
    const key = t.divisions?.name ?? "Other";
    (byDivision.get(key) ?? byDivision.set(key, []).get(key)!).push(t);
  }

  return (
    <>
      <PageHeader
        eyebrow="Competitive"
        title="Teams"
        description="Every RSC competitive roster. Teams are listed alphabetically within each division."
      />
      {teams.length === 0 ? (
        <EmptyState title="No teams yet">Owners can create teams from the admin area.</EmptyState>
      ) : (
        <div className="space-y-12">
          {[...byDivision.entries()].map(([division, list]) => (
            <section key={division} aria-labelledby={`div-${division}`}>
              <h2 id={`div-${division}`} className="mb-5 text-2xl text-rsc-silver">
                {division}
              </h2>
              <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {list.map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`/members/teams/${t.slug}`}
                      className="group flex h-full items-center gap-5 border border-rsc-line bg-rsc-surface p-5 transition-colors hover:border-rsc-purple"
                    >
                      <TeamLogo src={t.logo_path ? logos.get(t.logo_path) : null} name={t.name} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-2xl font-bold tracking-wide uppercase group-hover:text-rsc-purple-tint">
                          {t.name}
                        </p>
                        {t.tagline && (
                          <p className="truncate text-sm text-rsc-muted">{t.tagline}</p>
                        )}
                        <p className="mt-2 flex items-center gap-2 text-sm text-rsc-silver">
                          Record{" "}
                          <span className="font-semibold text-white tabular-nums">
                            {formatRecord(records.get(t.id))}
                          </span>
                          {!t.active && <Badge>Inactive</Badge>}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
