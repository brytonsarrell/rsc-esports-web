import Link from "next/link";
import { PageHeader } from "@/components/members/PageHeader";
import { ResultsTable, UpcomingList, type EventRow } from "@/components/members/EventList";
import { TeamLogo } from "@/components/members/TeamLogo";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocalDateTime } from "@/components/ui/LocalDateTime";
import { canManageTeam, requireMember } from "@/lib/auth/viewer";
import { signedUrl } from "@/lib/data/storage";
import { formatRecord, getRecords, getRoster, getTeamBySlug } from "@/lib/data/teams";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({ params }: PageProps<"/members/teams/[slug]">) {
  return { title: (await params).slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) };
}

const EVENT_COLUMNS =
  "id, kind, title, opponent, starts_at, notes, status, result, team_score, opponent_score, placement";

export default async function TeamPage({ params }: PageProps<"/members/teams/[slug]">) {
  const viewer = await requireMember();
  const team = await getTeamBySlug((await params).slug);
  const supabase = await createClient();
  const now = new Date().toISOString();
  const onTeam = viewer.teamIds.includes(team.id);
  const manager = canManageTeam(viewer, team.id);

  const [roster, records, logo, upcoming, recent, achievements, announcements, mine] =
    await Promise.all([
      getRoster(team.id),
      getRecords([team.id]),
      signedUrl(supabase, "team-logos", team.logo_path),
      supabase
        .from("team_events")
        .select(EVENT_COLUMNS)
        .eq("team_id", team.id)
        .eq("status", "scheduled")
        .gte("starts_at", now)
        .order("starts_at")
        .limit(10),
      supabase
        .from("team_events")
        .select(EVENT_COLUMNS)
        .eq("team_id", team.id)
        .eq("status", "completed")
        .neq("kind", "training")
        .order("starts_at", { ascending: false })
        .limit(5),
      supabase
        .from("team_achievements")
        .select("id, title, placement, achieved_on")
        .eq("team_id", team.id)
        .order("achieved_on", { ascending: false }),
      onTeam || viewer.role === "owner"
        ? supabase
            .from("team_announcements")
            .select("id, body, created_at")
            .eq("team_id", team.id)
            .order("created_at", { ascending: false })
            .limit(5)
        : Promise.resolve({ data: [] as { id: string; body: string; created_at: string }[] }),
      onTeam
        ? supabase.from("attendance").select("event_id, status").eq("user_id", viewer.id)
        : Promise.resolve({ data: [] }),
    ]);

  const starters = roster.filter((m) => m.slot === "starter");
  const subs = roster.filter((m) => m.slot === "substitute");
  const captain = roster.find((m) => m.is_captain);
  const myResponses = new Map((mine.data ?? []).map((r) => [r.event_id, r.status]));

  return (
    <>
      <PageHeader
        eyebrow={team.divisions?.name ?? "Team"}
        title={
          <span className="flex items-center gap-5">
            <TeamLogo src={logo} name={team.name} className="size-14" />
            {team.name}
          </span>
        }
        description={team.tagline}
        actions={
          <>
            <ButtonLink
              href={`/members/competitive/history?team=${team.slug}`}
              variant="secondary"
              size="sm"
            >
              Match history
            </ButtonLink>
            {manager && (
              <ButtonLink href={`/members/teams/${team.slug}/manage`} size="sm">
                Captain tools
              </ButtonLink>
            )}
          </>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-8">
          {/* Roster */}
          <Card as="section">
            <CardHeader
              title="Roster"
              action={
                captain && (
                  <span className="text-sm text-rsc-silver">
                    Captain: <span className="font-semibold text-white">{captain.username}</span>
                    {captain.in_game_role ? ` · ${captain.in_game_role}` : ""}
                  </span>
                )
              }
            />
            <RosterTable title="Starting roster" members={starters} />
            <RosterTable title="Substitutes" members={subs} />
          </Card>

          {/* Upcoming */}
          <section aria-labelledby="upcoming-heading">
            <h2 id="upcoming-heading" className="mb-4 text-2xl">
              Upcoming
            </h2>
            {upcoming.data && upcoming.data.length > 0 ? (
              <UpcomingList
                events={upcoming.data as EventRow[]}
                myResponses={myResponses}
                canRespond={() => onTeam}
              />
            ) : (
              <EmptyState title="Nothing scheduled" />
            )}
          </section>

          {/* Recent results */}
          <section aria-labelledby="results-heading">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="results-heading" className="text-2xl">
                Recent results
              </h2>
              <Link
                href={`/members/competitive/history?team=${team.slug}`}
                className="text-sm text-rsc-purple-tint hover:text-white"
              >
                Full history →
              </Link>
            </div>
            {recent.data && recent.data.length > 0 ? (
              <ResultsTable events={recent.data as EventRow[]} />
            ) : (
              <EmptyState title="No results yet" />
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <Card className="p-5">
            <p className="text-xs tracking-[0.2em] text-rsc-muted uppercase">Team record</p>
            <p className="mt-1 font-display text-5xl font-bold tabular-nums">
              {formatRecord(records.get(team.id))}
            </p>
            <p className="mt-1 text-xs text-rsc-muted">Matches and tournaments. Scrims excluded.</p>
          </Card>

          {team.about && (
            <Card className="p-5">
              <h2 className="mb-2 text-lg">About</h2>
              <p className="text-sm leading-relaxed whitespace-pre-line text-rsc-silver">
                {team.about}
              </p>
            </Card>
          )}

          <Card className="p-5">
            <h2 className="mb-3 text-lg">Achievements</h2>
            {achievements.data && achievements.data.length > 0 ? (
              <ul className="space-y-3">
                {achievements.data.map((a) => (
                  <li key={a.id} className="border-l-2 border-rsc-purple pl-3">
                    <p className="font-semibold">{a.title}</p>
                    <p className="text-sm text-rsc-muted">
                      {a.placement && <span className="text-rsc-silver">{a.placement} · </span>}
                      <LocalDateTime iso={`${a.achieved_on}T12:00:00Z`} dateOnly />
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-rsc-muted">None recorded yet.</p>
            )}
          </Card>

          {(onTeam || viewer.role === "owner") && (
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg">Team announcements</h2>
                <Badge>Team only</Badge>
              </div>
              {announcements.data && announcements.data.length > 0 ? (
                <ul className="space-y-4">
                  {announcements.data.map((a) => (
                    <li key={a.id} className="text-sm">
                      <p className="leading-relaxed whitespace-pre-line text-rsc-silver">
                        {a.body}
                      </p>
                      <LocalDateTime
                        iso={a.created_at}
                        dateOnly
                        className="mt-1 block text-xs text-rsc-muted"
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-rsc-muted">No announcements.</p>
              )}
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}

function RosterTable({
  title,
  members,
}: {
  title: string;
  members: Awaited<ReturnType<typeof getRoster>>;
}) {
  return (
    <div className="px-5 py-4">
      <h3 className="mb-2 text-sm tracking-[0.2em] text-rsc-muted">{title}</h3>
      {members.length === 0 ? (
        <p className="py-2 text-sm text-rsc-muted">None.</p>
      ) : (
        <ul className="divide-y divide-rsc-line">
          {members.map((m) => (
            <li key={m.user_id} className="flex items-center justify-between gap-4 py-2.5">
              <span className="flex items-center gap-2">
                <Link
                  href={`/members/players/${encodeURIComponent(m.username)}`}
                  className="font-semibold hover:text-rsc-purple-tint"
                >
                  {m.username}
                </Link>
                {m.is_captain && <Badge tone="purple">Captain</Badge>}
              </span>
              <span className="text-sm text-rsc-silver">{m.in_game_role ?? "Role not set"}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
