import { describe, expect, it } from "vitest";
import {
  channelSchema,
  eventSchema,
  messageSchema,
  normalizeSocial,
  profileSchema,
  resultSchema,
  slugifyChannelName,
  usernameSchema,
} from "@/lib/validation/schemas";
import { safeNextPath } from "@/lib/utils";

describe("normalizeSocial", () => {
  it.each([
    ["twitch", "rsc_wraith", "https://twitch.tv/rsc_wraith"],
    ["twitch", "@rsc_wraith", "https://twitch.tv/rsc_wraith"],
    ["twitch", "https://www.twitch.tv/rsc_wraith/", "https://twitch.tv/rsc_wraith"],
    ["twitch", "twitch.tv/rsc_wraith", "https://twitch.tv/rsc_wraith"],
    ["kick", "https://kick.com/vanta", "https://kick.com/vanta"],
    ["instagram", "nightjar.gg", "https://instagram.com/nightjar.gg"],
  ] as const)("%s %s → %s", (platform, input, expected) => {
    expect(normalizeSocial(platform, input)).toBe(expected);
  });

  it("treats blank as cleared", () => expect(normalizeSocial("kick", "  ")).toBeNull());

  it.each([
    ["twitch", "https://evil.com/twitch.tv"],
    ["twitch", "https://twitch.tv.evil.com/x"],
    ["instagram", "https://instagram.com/p/abc123"],
    ["kick", "javascript:alert(1)"],
    ["twitch", "has spaces"],
  ] as const)("rejects %s %s", (platform, input) => {
    expect(normalizeSocial(platform, input)).toBeUndefined();
  });
});

describe("usernameSchema", () => {
  it("accepts URL-safe names", () =>
    expect(usernameSchema.safeParse("Night_jar.99").success).toBe(true));
  it.each(["ab", "a".repeat(25), "has space", "emoji🔥", "slash/name"])("rejects %s", (v) => {
    expect(usernameSchema.safeParse(v).success).toBe(false);
  });
});

describe("profileSchema", () => {
  it("normalises socials and blanks", () => {
    const parsed = profileSchema.parse({
      username: "Ember",
      bio: "  ",
      twitch_url: "ember_live",
      kick_url: "",
      instagram_url: "",
      preferred_role_id: "3",
    });
    expect(parsed).toMatchObject({
      bio: null,
      twitch_url: "https://twitch.tv/ember_live",
      kick_url: null,
      preferred_role_id: 3,
    });
  });

  it("rejects a bio over 280 characters", () => {
    const r = profileSchema.safeParse({
      username: "Ember",
      bio: "x".repeat(281),
      twitch_url: "",
      kick_url: "",
      instagram_url: "",
      preferred_role_id: "",
    });
    expect(r.success).toBe(false);
  });
});

describe("eventSchema", () => {
  it("drops the opponent for training", () => {
    const e = eventSchema.parse({
      kind: "training",
      title: "VOD",
      opponent: "Someone",
      starts_at: "2026-06-01T20:00:00.000Z",
      notes: "",
    });
    expect(e.opponent).toBeNull();
  });
  it("requires a real timestamp", () => {
    expect(
      eventSchema.safeParse({
        kind: "match",
        title: "x",
        opponent: "",
        starts_at: "tomorrow",
        notes: "",
      }).success,
    ).toBe(false);
  });
});

describe("resultSchema", () => {
  it("requires both scores or neither", () => {
    const r = resultSchema.safeParse({
      outcome: "completed",
      result: "win",
      team_score: "3",
      opponent_score: "",
      placement: "",
    });
    expect(r.success).toBe(false);
  });
  it("accepts a cancelled event with no result", () => {
    expect(
      resultSchema.safeParse({
        outcome: "cancelled",
        result: "",
        team_score: "",
        opponent_score: "",
        placement: "",
      }).success,
    ).toBe(true);
  });
});

describe("safeNextPath", () => {
  it.each([
    [null, "/members"],
    ["/members/teams", "/members/teams"],
    ["https://evil.com", "/members"],
    ["//evil.com", "/members"],
    ["/\\evil.com", "/members"],
  ])("%s → %s", (input, expected) => expect(safeNextPath(input)).toBe(expected));
});

describe("slugifyChannelName", () => {
  it.each([
    ["Scrim Talk!", "scrim-talk"],
    ["  LFG -- Ranked  ", "lfg-ranked"],
    ["general", "general"],
    ["R6 / Siege", "r6-siege"],
    ["***", ""],
  ])("%s → %s", (input, expected) => expect(slugifyChannelName(input)).toBe(expected));
});

describe("channelSchema", () => {
  it("turns text channel names into slugs", () => {
    const r = channelSchema.parse({ kind: "text", name: "Scrim Talk", topic: "" });
    expect(r).toEqual({ kind: "text", name: "scrim-talk", topic: null });
  });

  it("keeps voice channel names as typed", () => {
    const r = channelSchema.parse({ kind: "voice", name: " Squad 1 ", topic: "Ranked" });
    expect(r).toEqual({ kind: "voice", name: "Squad 1", topic: "Ranked" });
  });

  it("rejects text names with no letters or numbers", () => {
    const r = channelSchema.safeParse({ kind: "text", name: "!!!", topic: "" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["name"]);
  });

  it("rejects names over 32 characters and unknown kinds", () => {
    expect(
      channelSchema.safeParse({ kind: "voice", name: "x".repeat(33), topic: "" }).success,
    ).toBe(false);
    expect(channelSchema.safeParse({ kind: "video", name: "x", topic: "" }).success).toBe(false);
  });
});

describe("messageSchema", () => {
  it("trims and requires text", () => {
    expect(messageSchema.parse({ body: "  gg  " }).body).toBe("gg");
    expect(messageSchema.safeParse({ body: "   " }).success).toBe(false);
  });

  it("caps messages at 2,000 characters", () => {
    expect(messageSchema.safeParse({ body: "x".repeat(2000) }).success).toBe(true);
    expect(messageSchema.safeParse({ body: "x".repeat(2001) }).success).toBe(false);
  });
});
