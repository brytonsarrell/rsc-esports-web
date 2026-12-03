import { describe, expect, it } from "vitest";
import {
  computeAttendance,
  percent,
  type AttendanceResponse,
  type TeamEvent,
} from "@/lib/attendance";

const now = new Date("2026-06-01T12:00:00Z");
const ev = (
  id: string,
  startsAt: string,
  status: TeamEvent["status"] = "completed",
): TeamEvent => ({ id, startsAt, status });
const said = (
  eventId: string,
  userId: string,
  status: AttendanceResponse["status"],
): AttendanceResponse => ({ eventId, userId, status });

describe("percent", () => {
  it("is null when nothing is expected", () => expect(percent(0, 0)).toBeNull());
  it("rounds to a whole percent", () => expect(percent(2, 3)).toBe(67));
});

describe("computeAttendance", () => {
  const events = [
    ev("e1", "2026-05-01T20:00:00Z"),
    ev("e2", "2026-05-08T20:00:00Z"),
    ev("e3", "2026-05-15T20:00:00Z", "cancelled"),
    ev("e4", "2026-05-22T20:00:00Z", "scheduled"), // past but no result entered yet — still counts
    ev("e5", "2026-06-10T20:00:00Z", "scheduled"), // future — never counts
  ];

  it("counts only 'attending' responses on past, non-cancelled events", () => {
    const { players } = computeAttendance(
      [{ userId: "a", joinedAt: "2026-01-01T00:00:00Z" }],
      events,
      [
        said("e1", "a", "attending"),
        said("e2", "a", "tentative"),
        said("e3", "a", "attending"),
        said("e5", "a", "attending"),
      ],
      now,
    );
    expect(players.get("a")).toEqual({ attended: 1, expected: 3, percent: 33 });
  });

  it("treats a missing response as not attending", () => {
    const { players } = computeAttendance(
      [{ userId: "b", joinedAt: "2026-01-01T00:00:00Z" }],
      events,
      [],
      now,
    );
    expect(players.get("b")).toEqual({ attended: 0, expected: 3, percent: 0 });
  });

  it("only expects events after the player joined the roster", () => {
    const { players } = computeAttendance(
      [{ userId: "c", joinedAt: "2026-05-10T00:00:00Z" }],
      events,
      [said("e4", "c", "attending")],
      now,
    );
    expect(players.get("c")).toEqual({ attended: 1, expected: 1, percent: 100 });
  });

  it("returns null for a player with nothing expected yet", () => {
    const { players } = computeAttendance(
      [{ userId: "d", joinedAt: "2026-05-30T00:00:00Z" }],
      events,
      [],
      now,
    );
    expect(players.get("d")?.percent).toBeNull();
  });

  it("team percent is total attended over total expected", () => {
    const { team } = computeAttendance(
      [
        { userId: "a", joinedAt: "2026-01-01T00:00:00Z" },
        { userId: "c", joinedAt: "2026-05-10T00:00:00Z" },
      ],
      events,
      [said("e1", "a", "attending"), said("e2", "a", "attending"), said("e4", "c", "attending")],
      now,
    );
    expect(team).toEqual({ attended: 3, expected: 4, percent: 75 });
  });
});
