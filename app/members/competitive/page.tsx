import Link from "next/link";
import { PageHeader } from "@/components/members/PageHeader";
import { UpcomingList, type EventRow } from "@/components/members/EventList";
import { TeamFilter } from "@/components/members/TeamFilter";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { requireMember } from "@/lib/auth/viewer";
import { formatRecord, getRecords, getTeams } from "@/lib/data/teams";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Competitive" };

/**
 * Members-only competitive hub: schedules across teams and each team's record
 * shown separately (alphabetical, no standings table — style guide §6).
 */
export default async function CompetitivePage({ searchParams }: PageProps<"/members/competitive">) {
  const viewer = await requireMember();
  const teamSlug =
    typeof (await searchParams).team === "string" ? String((await searchParams).team) : null;
  const supabase = await createClient();
  const [teams, records] = await Promise.all([getTeams(), getRecords()]);
  const activeTeams = teams.filter((t) => t.active);
  const team = teamSlug ? teams.find((t) => t.slug === teamSlug) : undefined;

  let q = supabase
    .from("team_events")
    .select("id, kind, title, opponent, starts_at, notes, status, team_id, teams(slug, name)")
    .eq("status", "scheduled")
    .gte("starts_at", new Date().toISOString())
    .order("starts_at")
    .limit(40);
  if (team) q = q.eq("team_id", team.id);

  const [{ data: upcoming }, { data: achievements }, { data: mine }] = await Promise.all([
    q,
    supabase
      .from("team_achievements")
      .select("id, team_id, title, placement, achieved_on")
      .order("achieved_on", { ascending: false }),
    supabase.from("attendance").select("event_id, status").eq("user_id", viewer.id),
  ]);

  const events: (EventRow & { team_id: string })[] = (upcoming ?? []).map((e) => ({
    ...e,
    team: e.teams,
  }));
  const myResponses = new Map((mine ?? []).map((r) => [r.event_id, r.status]));

  return (
    <>
      <PageHeader
        eyebrow="Competitive"
        title="Schedules & records"
        description="Upcoming scrims, matches, tournaments, and training across RSC teams."
        actions={
          <ButtonLink href="/members/competitive/history" variant="secondary" size="sm">
            Match history
          </ButtonLink>
        }
      />

      <section aria-labelledby="upcoming-heading" className="mb-14">
        <h2 id="upcoming-heading" className="mb-4 text-2xl">
          Upcoming
        </h2>
        <TeamFilter base="/members/competitive" teams={activeTeams} active={team?.slug ?? null} />
        {events.length > 0 ? (
          <UpcomingList
            events={events}
            showTeam
            myResponses={myResponses}
            canRespond={(e) =>
              viewer.teamIds.includes((e as EventRow & { team_id: string }).team_id)
            }
          />
        ) : (
          <EmptyState title="Nothing scheduled" />
        )}
      </section>

      <section aria-labelledby="records-heading">
        <h2 id="records-heading" className="mb-4 text-2xl">
          Team records
        </h2>
        <p className="mb-6 text-sm text-rsc-muted">
          Each team’s record from matches and tournaments, listed alphabetically.
        </p>
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {activeTeams.map((t) => {
            const teamAchievements = (achievements ?? [])
              .filter((a) => a.team_id === t.id)
              .slice(0, 3);
            return (
              <li key={t.id}>
                <Card className="h-full p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        href={`/members/teams/${t.slug}`}
                        className="font-display text-2xl font-bold tracking-wide uppercase hover:text-rsc-purple-tint"
                      >
                        {t.name}
                      </Link>
                      <p className="text-sm text-rsc-muted">{t.divisions?.name}</p>
                    </div>
                    <p className="font-display text-3xl font-bold tabular-nums">
                      {formatRecord(records.get(t.id))}
                    </p>
                  </div>
                  {teamAchievements.length > 0 && (
                    <ul className="mt-4 space-y-1 border-t border-rsc-line pt-3 text-sm">
                      {teamAchievements.map((a) => (
                        <li key={a.id} className="text-rsc-silver">
                          {a.placement && (
                            <span className="font-semibold text-white">{a.placement}</span>
                          )}{" "}
                          {a.title}
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
