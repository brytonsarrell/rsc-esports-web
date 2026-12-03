/**
 * Attendance percentages (style guide §5).
 *
 * Definition — documented for the launch checklist:
 *   expected  = the team's events that have already started, are not cancelled,
 *               and started on/after the player joined the roster
 *   attended  = of those, events the player marked "attending"
 *   percent   = attended / expected, rounded; null when nothing is expected yet
 *   team %    = Σ attended / Σ expected across the current roster
 * No response counts as not attending. Tentative/unavailable do not count.
 */
export type AttendanceStatus = "attending" | "tentative" | "unavailable";

export type RosterEntry = { userId: string; joinedAt: string };
export type TeamEvent = {
  id: string;
  startsAt: string;
  status: "scheduled" | "completed" | "cancelled";
};
export type AttendanceResponse = { eventId: string; userId: string; status: AttendanceStatus };

export type AttendanceSummary = { attended: number; expected: number; percent: number | null };

export function percent(attended: number, expected: number): number | null {
  return expected === 0 ? null : Math.round((attended / expected) * 100);
}

export function computeAttendance(
  roster: RosterEntry[],
  events: TeamEvent[],
  responses: AttendanceResponse[],
  now: Date = new Date(),
): { players: Map<string, AttendanceSummary>; team: AttendanceSummary } {
  const past = events.filter(
    (e) => e.status !== "cancelled" && Date.parse(e.startsAt) <= now.getTime(),
  );
  const attending = new Set(
    responses.filter((r) => r.status === "attending").map((r) => `${r.eventId}:${r.userId}`),
  );

  const players = new Map<string, AttendanceSummary>();
  let teamAttended = 0;
  let teamExpected = 0;

  for (const p of roster) {
    const joined = Date.parse(p.joinedAt);
    const expectedEvents = past.filter((e) => Date.parse(e.startsAt) >= joined);
    const attended = expectedEvents.filter((e) => attending.has(`${e.id}:${p.userId}`)).length;
    players.set(p.userId, {
      attended,
      expected: expectedEvents.length,
      percent: percent(attended, expectedEvents.length),
    });
    teamAttended += attended;
    teamExpected += expectedEvents.length;
  }

  return {
    players,
    team: {
      attended: teamAttended,
      expected: teamExpected,
      percent: percent(teamAttended, teamExpected),
    },
  };
}
