import { ResultBadge, scoreText, type EventRow } from "@/components/members/EventList";
import { ResultForm } from "@/components/members/ResultForm";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ActionForm } from "@/components/ui/FormStatus";
import { LocalDateTime } from "@/components/ui/LocalDateTime";
import { requireTeamManager } from "@/lib/auth/viewer";
import { getTeamBySlug } from "@/lib/data/teams";
import { createClient } from "@/lib/supabase/server";
import { EVENT_KIND_LABEL } from "@/lib/utils";
import { recordResult, reopenEvent } from "../actions";

export const metadata = { title: "Results" };

const COLUMNS =
  "id, kind, title, opponent, starts_at, status, result, team_score, opponent_score, placement";

export default async function ManageResultsPage({
  params,
}: PageProps<"/members/teams/[slug]/manage/results">) {
  const team = await getTeamBySlug((await params).slug);
  await requireTeamManager(team.id);
  const supabase = await createClient();
  const now = new Date().toISOString();

  const [{ data: awaiting }, { data: upcoming }, { data: done }] = await Promise.all([
    supabase
      .from("team_events")
      .select(COLUMNS)
      .eq("team_id", team.id)
      .eq("status", "scheduled")
      .lt("starts_at", now)
      .order("starts_at", { ascending: false }),
    supabase
      .from("team_events")
      .select(COLUMNS)
      .eq("team_id", team.id)
      .eq("status", "scheduled")
      .gte("starts_at", now)
      .order("starts_at")
      .limit(10),
    supabase
      .from("team_events")
      .select(COLUMNS)
      .eq("team_id", team.id)
      .neq("status", "scheduled")
      .order("starts_at", { ascending: false })
      .limit(20),
  ]);

  return (
    <div className="space-y-8">
      <Card as="section">
        <CardHeader title="Awaiting results" />
        {awaiting && awaiting.length > 0 ? (
          <ul className="divide-y divide-rsc-line">
            {awaiting.map((e) => (
              <li key={e.id} className="space-y-3 px-5 py-4">
                <EventSummary e={e as EventRow} />
                <ResultForm teamId={team.id} eventId={e.id} kind={e.kind} action={recordResult} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-5">
            <EmptyState title="All caught up">
              Past events will appear here until a result is recorded.
            </EmptyState>
          </div>
        )}
      </Card>

      {upcoming && upcoming.length > 0 && (
        <Card as="section">
          <CardHeader title="Upcoming (cancel if needed)" />
          <ul className="divide-y divide-rsc-line">
            {upcoming.map((e) => (
              <li key={e.id} className="space-y-3 px-5 py-4">
                <EventSummary e={e as EventRow} />
                <ResultForm teamId={team.id} eventId={e.id} kind={e.kind} action={recordResult} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card as="section">
        <CardHeader title="Recorded" />
        {done && done.length > 0 ? (
          <ul className="divide-y divide-rsc-line">
            {done.map((e) => (
              <li
                key={e.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <EventSummary e={e as EventRow} />
                <div className="flex items-center gap-4">
                  <ResultBadge e={e as EventRow} />
                  <span className="w-16 text-right font-semibold tabular-nums">
                    {scoreText(e as EventRow)}
                  </span>
                  <ActionForm action={reopenEvent} compact>
                    <input type="hidden" name="team_id" value={team.id} />
                    <input type="hidden" name="event_id" value={e.id} />
                    <button
                      type="submit"
                      className="text-xs font-semibold text-rsc-purple-tint hover:text-white"
                    >
                      Edit
                    </button>
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-5">
            <EmptyState title="No results recorded yet" />
          </div>
        )}
      </Card>
    </div>
  );
}

function EventSummary({ e }: { e: EventRow }) {
  return (
    <div>
      <Badge tone={e.kind === "training" ? "neutral" : "purple"}>{EVENT_KIND_LABEL[e.kind]}</Badge>
      <p className="mt-1.5 font-semibold">
        {e.title}
        {e.opponent && <span className="font-normal text-rsc-silver"> vs {e.opponent}</span>}
      </p>
      <LocalDateTime iso={e.starts_at} className="text-sm text-rsc-muted" />
    </div>
  );
}
