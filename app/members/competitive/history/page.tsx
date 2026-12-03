import { PageHeader } from "@/components/members/PageHeader";
import { ResultsTable, type EventRow } from "@/components/members/EventList";
import { TeamFilter } from "@/components/members/TeamFilter";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { requireMember } from "@/lib/auth/viewer";
import { formatRecord, getRecords, getTeams } from "@/lib/data/teams";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Match history" };

/** Opponent, date, result, and score for completed events (style guide §6). */
export default async function HistoryPage({
  searchParams,
}: PageProps<"/members/competitive/history">) {
  await requireMember();
  const params = await searchParams;
  const teamSlug = typeof params.team === "string" ? params.team : null;
  const supabase = await createClient();
  const [teams, records] = await Promise.all([getTeams(), getRecords()]);
  const team = teamSlug ? teams.find((t) => t.slug === teamSlug) : undefined;

  let q = supabase
    .from("team_events")
    .select(
      "id, kind, title, opponent, starts_at, status, result, team_score, opponent_score, placement, teams(slug, name)",
    )
    .in("status", ["completed", "cancelled"])
    .neq("kind", "training")
    .order("starts_at", { ascending: false })
    .limit(200);
  if (team) q = q.eq("team_id", team.id);
  const { data } = await q;
  const events: EventRow[] = (data ?? []).map((e) => ({ ...e, team: e.teams }));

  return (
    <>
      <PageHeader
        eyebrow="Competitive"
        title={team ? `${team.name} history` : "Match history"}
        description={
          team
            ? `Record: ${formatRecord(records.get(team.id))} (matches and tournaments).`
            : "Results from every RSC team."
        }
        actions={
          <ButtonLink href="/members/competitive" variant="ghost" size="sm">
            ← Schedules
          </ButtonLink>
        }
      />
      <TeamFilter base="/members/competitive/history" teams={teams} active={team?.slug ?? null} />
      {events.length > 0 ? (
        <ResultsTable events={events} showTeam={!team} />
      ) : (
        <EmptyState title="No results yet" />
      )}
    </>
  );
}
