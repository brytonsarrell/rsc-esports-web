/**
 * Site-wide settings and public copy constants.
 * Items marked TODO(RSC) must be supplied by RSC leadership before launch
 * (style guide §8 launch checklist).
 */
export const site = {
  name: "Rogue Shadow Company",
  shortName: "RSC",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  description:
    "Rogue Shadow Company (RSC) is a competitive esports organization for Call of Duty and Rainbow Six Siege, built on disciplined teams and a serious community.",
  /** TODO(RSC): founding date is required before publication (style guide §2). ISO date, e.g. "2023-04-01". */
  foundingDate: null as string | null,
  /** Contact for privacy requests. TODO(RSC): replace with the official address. */
  privacyContact: "privacy@example.com",
} as const;

export type SocialLink = { label: string; href: string };

/**
 * Official platform links — rendered in the footer only (no social-media page).
 * TODO(RSC): fill in official URLs. Empty hrefs render as "link pending" labels.
 */
export const socialLinks: SocialLink[] = [
  { label: "Twitch", href: "" },
  { label: "Kick", href: "" },
  { label: "Instagram", href: "" },
  { label: "X", href: "" },
  { label: "YouTube", href: "" },
];

export const publicNav = [
  { href: "/divisions", label: "Divisions" },
  { href: "/casual-gaming", label: "Casual Gaming" },
  { href: "/membership", label: "Membership" },
  { href: "/recruitment", label: "Recruitment" },
] as const;

export function foundingYear(): string | null {
  return site.foundingDate ? String(new Date(site.foundingDate).getUTCFullYear()) : null;
}
