import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { LocalDateTime } from "@/components/ui/LocalDateTime";
import { EVENT_KIND_LABEL, RESULT_LABEL, ordinal } from "@/lib/utils";
import { AttendanceToggle } from "./AttendanceToggle";

export type EventRow = {
  id: string;
  kind: keyof typeof EVENT_KIND_LABEL;
  title: string;
  opponent: string | null;
  starts_at: string;
  notes?: string | null;
  status: "scheduled" | "completed" | "cancelled";
  result?: keyof typeof RESULT_LABEL | null;
  team_score?: number | null;
  opponent_score?: number | null;
  placement?: number | null;
  team?: { slug: string; name: string } | null;
};

export function UpcomingList({
  events,
  myResponses,
  canRespond,
  showTeam = false,
}: {
  events: EventRow[];
  myResponses?: Map<string, "attending" | "tentative" | "unavailable">;
  canRespond?: (e: EventRow) => boolean;
  showTeam?: boolean;
}) {
  return (
    <ul className="divide-y divide-rsc-line border border-rsc-line">
      {events.map((e) => (
        <li
          key={e.id}
          className="flex flex-col gap-3 bg-rsc-surface px-5 py-4 md:flex-row md:items-center md:justify-between"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={e.kind === "training" ? "neutral" : "purple"}>
                {EVENT_KIND_LABEL[e.kind]}
              </Badge>
              {showTeam && e.team && (
                <Link
                  href={`/members/teams/${e.team.slug}`}
                  className="text-sm font-semibold text-rsc-silver hover:text-white"
                >
                  {e.team.name}
                </Link>
              )}
            </div>
            <p className="mt-1.5 font-semibold">
              {e.title}
              {e.opponent && <span className="font-normal text-rsc-silver"> vs {e.opponent}</span>}
            </p>
            <LocalDateTime iso={e.starts_at} className="text-sm text-rsc-muted" />
            {e.notes && <p className="mt-1 text-sm text-rsc-muted">{e.notes}</p>}
          </div>
          {canRespond?.(e) && (
            <AttendanceToggle
              eventId={e.id}
              current={myResponses?.get(e.id) ?? null}
              eventLabel={e.title}
            />
          )}
        </li>
      ))}
    </ul>
  );
}

export function ResultBadge({ e }: { e: EventRow }) {
  if (e.status === "cancelled") return <Badge>Cancelled</Badge>;
  if (e.result)
    return (
      <Badge tone={e.result === "win" ? "success" : e.result === "loss" ? "danger" : "warning"}>
        {RESULT_LABEL[e.result]}
      </Badge>
    );
  if (e.placement) return <Badge tone="purple">{ordinal(e.placement)} place</Badge>;
  return <Badge>Completed</Badge>;
}

export function scoreText(e: EventRow) {
  if (e.team_score != null && e.opponent_score != null)
    return `${e.team_score}–${e.opponent_score}`;
  return "—";
}

export function ResultsTable({
  events,
  showTeam = false,
}: {
  events: EventRow[];
  showTeam?: boolean;
}) {
  return (
    <div className="overflow-x-auto border border-rsc-line">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <thead className="bg-rsc-raised text-xs tracking-wider text-rsc-silver uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">
              Date
            </th>
            {showTeam && (
              <th scope="col" className="px-4 py-3">
                Team
              </th>
            )}
            <th scope="col" className="px-4 py-3">
              Event
            </th>
            <th scope="col" className="px-4 py-3">
              Opponent
            </th>
            <th scope="col" className="px-4 py-3">
              Result
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Score
            </th>
          </tr>
        </thead>
        <tbody>
          {events.map((e) => (
            <tr key={e.id} className="border-t border-rsc-line bg-rsc-surface">
              <td className="px-4 py-3 whitespace-nowrap text-rsc-silver">
                <LocalDateTime iso={e.starts_at} dateOnly />
              </td>
              {showTeam && (
                <td className="px-4 py-3">
                  {e.team && (
                    <Link
                      href={`/members/teams/${e.team.slug}`}
                      className="hover:text-rsc-purple-tint"
                    >
                      {e.team.name}
                    </Link>
                  )}
                </td>
              )}
              <td className="px-4 py-3">
                <span className="text-rsc-muted">{EVENT_KIND_LABEL[e.kind]} · </span>
                {e.title}
              </td>
              <td className="px-4 py-3">{e.opponent ?? "—"}</td>
              <td className="px-4 py-3">
                <ResultBadge e={e} />
              </td>
              <td className="px-4 py-3 text-right font-semibold tabular-nums">{scoreText(e)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
