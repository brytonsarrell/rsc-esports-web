export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function formatNumber(n: number | null | undefined) {
  return typeof n === "number" ? new Intl.NumberFormat("en-US").format(n) : "—";
}

/** Only allow same-site relative redirects (prevents open redirects). */
export function safeNextPath(next: string | null | undefined, fallback = "/members") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\"))
    return fallback;
  return next;
}

export const EVENT_KIND_LABEL = {
  scrim: "Scrim",
  match: "Match",
  tournament: "Tournament",
  training: "Training",
} as const;

export const RESULT_LABEL = { win: "Win", loss: "Loss", draw: "Draw" } as const;

export const ATTENDANCE_LABEL = {
  attending: "Attending",
  tentative: "Tentative",
  unavailable: "Unavailable",
} as const;

export function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}
