import { z } from "zod";

// ---------------------------------------------------------------- shared
const trimmed = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);
const optionalText = (max: number) => trimmed(max).transform((v) => (v === "" ? null : v));

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Usernames need at least 3 characters.")
  .max(24, "Usernames can be at most 24 characters.")
  .regex(/^[A-Za-z0-9_.-]+$/, "Use letters, numbers, periods, dashes, or underscores only.");

// ---------------------------------------------------------------- social links
type Platform = "twitch" | "kick" | "instagram";

const SOCIAL: Record<Platform, { host: string; handle: RegExp }> = {
  twitch: { host: "twitch.tv", handle: /^[A-Za-z0-9_]{2,30}$/ },
  kick: { host: "kick.com", handle: /^[A-Za-z0-9_-]{2,30}$/ },
  instagram: { host: "instagram.com", handle: /^[A-Za-z0-9_.]{1,30}$/ },
};

/**
 * Accepts a bare handle ("rsc_wraith", "@rsc_wraith") or a full profile URL and
 * normalises to https://<host>/<handle>. Anything else is rejected — matches the
 * database CHECK constraints.
 */
export function normalizeSocial(platform: Platform, input: string): string | null | undefined {
  const value = input.trim();
  if (value === "") return null;
  const { host, handle } = SOCIAL[platform];
  let candidate = value.replace(/^@/, "");
  if (/^(https?:\/\/)?(www\.)?/i.test(value) && value.toLowerCase().includes(host)) {
    try {
      const url = new URL(value.startsWith("http") ? value : `https://${value}`);
      const hostOk = url.hostname.toLowerCase().replace(/^www\./, "") === host;
      if (!hostOk) return undefined;
      candidate = url.pathname.replace(/^\/+|\/+$/g, "").replace(/^@/, "");
    } catch {
      return undefined;
    }
  }
  return handle.test(candidate) ? `https://${host}/${candidate}` : undefined;
}

const socialField = (platform: Platform, label: string) =>
  z.string().transform((v, ctx) => {
    const normalized = normalizeSocial(platform, v);
    if (normalized === undefined) {
      ctx.addIssue({
        code: "custom",
        message: `Enter your ${label} username or a ${SOCIAL[platform].host} profile link.`,
      });
      return z.NEVER;
    }
    return normalized;
  });

// ---------------------------------------------------------------- profile
export const profileSchema = z.object({
  username: usernameSchema,
  bio: optionalText(280),
  twitch_url: socialField("twitch", "Twitch"),
  kick_url: socialField("kick", "Kick"),
  instagram_url: socialField("instagram", "Instagram"),
  preferred_role_id: z
    .string()
    .transform((v) => (v === "" ? null : Number(v)))
    .pipe(z.number().int().positive().nullable()),
});

export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

export function validateImage(file: File | null): string | null {
  if (!file || file.size === 0) return null;
  if (!AVATAR_TYPES.includes(file.type as (typeof AVATAR_TYPES)[number]))
    return "Use a JPG, PNG, or WebP image.";
  if (file.size > AVATAR_MAX_BYTES) return "Images must be 2 MB or smaller.";
  return null;
}

// ---------------------------------------------------------------- application
export const applicationSchema = z.object({
  username: usernameSchema,
  division_ids: z.array(z.coerce.number().int().positive()).min(1, "Pick at least one division."),
  competitive_interest: z.boolean(),
  answers: z.record(z.string(), z.string()),
});

// ---------------------------------------------------------------- feed
export const feedPostSchema = z.object({
  title: z.string().trim().min(1, "Add a title.").max(120, "Keep titles under 120 characters."),
  body: z
    .string()
    .trim()
    .min(1, "Write something.")
    .max(5000, "Keep posts under 5,000 characters."),
});

// ---------------------------------------------------------------- teams
export const teamSchema = z.object({
  name: z.string().trim().min(2, "Team names need at least 2 characters.").max(48),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and single dashes.")
    .max(48),
  division_id: z.coerce.number().int().positive("Choose a division."),
  tagline: optionalText(120),
  about: optionalText(1000),
  active: z.boolean(),
});

export const EVENT_KINDS = ["scrim", "match", "tournament", "training"] as const;

export const eventSchema = z
  .object({
    kind: z.enum(EVENT_KINDS),
    title: z.string().trim().min(1, "Add a title.").max(80),
    opponent: optionalText(60),
    starts_at: z.iso.datetime({ offset: true, message: "Choose a valid date and time." }),
    notes: optionalText(500),
  })
  .transform((e) => (e.kind === "training" ? { ...e, opponent: null } : e));

const score = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : Number(v)))
  .pipe(z.number().int().min(0).max(999).nullable());

export const resultSchema = z
  .object({
    outcome: z.enum(["completed", "cancelled"]),
    result: z
      .string()
      .transform((v) => (v === "" ? null : v))
      .pipe(z.enum(["win", "loss", "draw"]).nullable()),
    team_score: score,
    opponent_score: score,
    placement: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : Number(v)))
      .pipe(z.number().int().min(1).max(999).nullable()),
  })
  .superRefine((r, ctx) => {
    if ((r.team_score === null) !== (r.opponent_score === null)) {
      ctx.addIssue({
        code: "custom",
        path: ["opponent_score"],
        message: "Enter both scores or leave both blank.",
      });
    }
  });

export const announcementSchema = z.object({
  body: z.string().trim().min(1, "Write an announcement.").max(2000),
});

export const achievementSchema = z.object({
  title: z.string().trim().min(1, "Add a title.").max(100),
  placement: optionalText(24),
  achieved_on: z.iso.date({ message: "Choose a date." }),
});

// ---------------------------------------------------------------- channels
export const CHANNEL_KINDS = ["text", "voice"] as const;
export const MESSAGE_MAX_LENGTH = 2000;

/** Text channels are Discord-style slugs: "Scrim Talk!" → "scrim-talk". */
export function slugifyChannelName(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const channelSchema = z
  .object({
    kind: z.enum(CHANNEL_KINDS),
    name: z
      .string()
      .trim()
      .min(1, "Name the channel.")
      .max(32, "Keep channel names to 32 characters."),
    topic: optionalText(120),
  })
  .transform((c) => (c.kind === "text" ? { ...c, name: slugifyChannelName(c.name) } : c))
  .refine((c) => c.name.length > 0, {
    path: ["name"],
    message: "Use at least one letter or number.",
  });

export const messageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Write a message.")
    .max(MESSAGE_MAX_LENGTH, "Keep messages under 2,000 characters."),
});
