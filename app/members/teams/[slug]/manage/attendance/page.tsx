import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocalDateTime } from "@/components/ui/LocalDateTime";
import { computeAttendance, type AttendanceStatus } from "@/lib/attendance";
import { requireTeamManager } from "@/lib/auth/viewer";
import { getRoster, getTeamBySlug } from "@/lib/data/teams";
import { createClient } from "@/lib/supabase/server";
import { ATTENDANCE_LABEL, EVENT_KIND_LABEL } from "@/lib/utils";

export const metadata = { title: "Attendance" };

const TONE = { attending: "success", tentative: "warning", unavailable: "danger" } as const;

/** View-only by design: no export or download (style guide §5). */
export default async function ManageAttendancePage({
  params,
}: PageProps<"/members/teams/[slug]/manage/attendance">) {
  const team = await getTeamBySlug((await params).slug);
  await requireTeamManager(team.id);
  const supabase = await createClient();
  const now = new Date();

  const [roster, { data: events }] = await Promise.all([
    getRoster(team.id),
    supabase
      .from("team_events")
      .select("id, kind, title, starts_at, status")
      .eq("team_id", team.id)
      .neq("status", "cancelled")
      .order("starts_at"),
  ]);
  const eventIds = (events ?? []).map((e) => e.id);
  const { data: responses } = eventIds.length
    ? await supabase.from("attendance").select("event_id, user_id, status").in("event_id", eventIds)
    : { data: [] };

  const summary = computeAttendance(
    roster.map((r) => ({ userId: r.user_id, joinedAt: r.joined_at })),
    (events ?? []).map((e) => ({ id: e.id, startsAt: e.starts_at, status: e.status })),
    (responses ?? []).map((r) => ({ eventId: r.event_id, userId: r.user_id, status: r.status })),
    now,
  );

  const past = (events ?? []).filter((e) => new Date(e.starts_at) <= now).slice(-6);
  const upcoming = (events ?? []).filter((e) => new Date(e.starts_at) > now).slice(0, 4);
  const columns = [...past, ...upcoming];
  const lookup = new Map(
    (responses ?? []).map((r) => [`${r.event_id}:${r.user_id}`, r.status as AttendanceStatus]),
  );

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs tracking-[0.2em] text-rsc-muted uppercase">Team attendance</p>
          <p className="mt-1 font-display text-5xl font-bold tabular-nums">
            {summary.team.percent === null ? "—" : `${summary.team.percent}%`}
          </p>
          <p className="text-xs text-rsc-muted">
            {summary.team.attended} of {summary.team.expected} player-events
          </p>
        </Card>
        <Card className="p-5 sm:col-span-2">
          <p className="text-sm leading-relaxed text-rsc-silver">
            Percentages count past, non-cancelled events since each player joined the roster. Only
            “Attending” counts, and a missing response counts as not attending. You’ll get a
            notification whenever a player changes their status.
          </p>
        </Card>
      </div>

      <Card as="section">
        <CardHeader title="By player" />
        {columns.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No events yet">
              Schedule events to start tracking attendance.
            </EmptyState>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[48rem] text-left text-sm">
              <thead className="text-xs text-rsc-muted">
                <tr>
                  <th
                    scope="col"
                    className="sticky left-0 bg-rsc-surface px-5 py-3 tracking-wider uppercase"
                  >
                    Player
                  </th>
                  <th scope="col" className="px-4 py-3 tracking-wider uppercase">
                    Overall
                  </th>
                  {columns.map((e) => (
                    <th key={e.id} scope="col" className="min-w-28 px-3 py-3 font-normal">
                      <span className="block font-semibold text-rsc-silver">
                        {EVENT_KIND_LABEL[e.kind]}
                      </span>
                      <LocalDateTime iso={e.starts_at} dateOnly />
                      {new Date(e.starts_at) > now && (
                        <span className="block text-rsc-purple-tint">Upcoming</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {roster.map((p) => {
                  const s = summary.players.get(p.user_id);
                  return (
                    <tr key={p.user_id} className="border-t border-rsc-line">
                      <th
                        scope="row"
                        className="sticky left-0 bg-rsc-surface px-5 py-3 font-semibold"
                      >
                        {p.username}
                      </th>
                      <td className="px-4 py-3 tabular-nums">
                        {s?.percent === null || s === undefined ? "—" : `${s.percent}%`}
                        {s && s.expected > 0 && (
                          <span className="block text-xs text-rsc-muted">
                            {s.attended}/{s.expected}
                          </span>
                        )}
                      </td>
                      {columns.map((e) => {
                        const status = lookup.get(`${e.id}:${p.user_id}`);
                        return (
                          <td key={e.id} className="px-3 py-3">
                            {status ? (
                              <Badge tone={TONE[status]}>{ATTENDANCE_LABEL[status]}</Badge>
                            ) : (
                              <span className="text-xs text-rsc-muted">No response</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
