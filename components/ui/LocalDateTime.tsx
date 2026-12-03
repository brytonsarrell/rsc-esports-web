"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Formats a timestamp in the viewer's own time zone. The server render uses
 * UTC (labelled), then the client swaps in local time after hydration.
 */
export function LocalDateTime({
  iso,
  dateOnly = false,
  className,
}: {
  iso: string;
  dateOnly?: boolean;
  className?: string;
}) {
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const date = new Date(iso);
  const options: Intl.DateTimeFormatOptions = dateOnly
    ? { month: "short", day: "numeric", year: "numeric" }
    : { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };

  const text = isClient
    ? new Intl.DateTimeFormat(undefined, {
        ...options,
        ...(dateOnly ? {} : { timeZoneName: "short" }),
      }).format(date)
    : new Intl.DateTimeFormat("en-US", {
        ...options,
        timeZone: "UTC",
        ...(dateOnly ? {} : { timeZoneName: "short" }),
      }).format(date);

  return (
    <time dateTime={iso} className={className}>
      {text}
    </time>
  );
}
