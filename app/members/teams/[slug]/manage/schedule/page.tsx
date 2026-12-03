import { EventForm } from "@/components/members/EventForm";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ActionForm } from "@/components/ui/FormStatus";
import { LocalDateTime } from "@/components/ui/LocalDateTime";
import { requireTeamManager } from "@/lib/auth/viewer";
import { getTeamBySlug } from "@/lib/data/teams";
import { createClient } from "@/lib/supabase/server";
import { EVENT_KIND_LABEL } from "@/lib/utils";
import { createEvent, deleteEvent } from "../actions";

export const metadata = { title: "Schedule" };

export default async function ManageSchedulePage({
  params,
}: PageProps<"/members/teams/[slug]/manage/schedule">) {
  const team = await getTeamBySlug((await params).slug);
  await requireTeamManager(team.id);
  const supabase = await createClient();
  const { data: events } = await supabase
    .from("team_events")
    .select("id, kind, title, opponent, starts_at, notes")
    .eq("team_id", team.id)
    .eq("status", "scheduled")
    .gte("starts_at", new Date().toISOString())
    .order("starts_at");

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_22rem]">
      <Card as="section">
        <CardHeader title="Upcoming schedule" />
        {events && events.length > 0 ? (
          <ul className="divide-y divide-rsc-line">
            {events.map((e) => (
              <li
                key={e.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <Badge tone={e.kind === "training" ? "neutral" : "purple"}>
                    {EVENT_KIND_LABEL[e.kind]}
                  </Badge>
                  <p className="mt-1.5 font-semibold">
                    {e.title}
                    {e.opponent && (
                      <span className="font-normal text-rsc-silver"> vs {e.opponent}</span>
                    )}
                  </p>
                  <LocalDateTime iso={e.starts_at} className="text-sm text-rsc-muted" />
                </div>
                <ActionForm
                  action={deleteEvent}
                  compact
                  confirmMessage={`Delete "${e.title}"? Attendance responses for it will be removed.`}
                >
                  <input type="hidden" name="team_id" value={team.id} />
                  <input type="hidden" name="event_id" value={e.id} />
                  <button
                    type="submit"
                    className="text-xs font-semibold text-rsc-danger hover:underline"
                  >
                    Delete
                  </button>
                </ActionForm>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-5">
            <EmptyState title="Nothing scheduled">
              Use the form to add scrims, matches, tournaments, or training.
            </EmptyState>
          </div>
        )}
      </Card>
      <Card as="section" className="h-fit">
        <CardHeader title="Schedule an event" />
        <div className="p-5">
          <EventForm teamId={team.id} action={createEvent} />
        </div>
      </Card>
    </div>
  );
}
