"use client";

import { useOptimistic, useTransition } from "react";
import { setAttendance } from "@/app/members/teams/actions";
import { cn } from "@/lib/utils";

type Status = "attending" | "tentative" | "unavailable";

const OPTIONS: { value: Status; label: string; active: string }[] = [
  {
    value: "attending",
    label: "Attending",
    active: "border-rsc-success bg-rsc-success/15 text-rsc-success",
  },
  {
    value: "tentative",
    label: "Tentative",
    active: "border-rsc-warning bg-rsc-warning/15 text-rsc-warning",
  },
  {
    value: "unavailable",
    label: "Unavailable",
    active: "border-rsc-danger bg-rsc-danger/15 text-rsc-danger",
  },
];

export function AttendanceToggle({
  eventId,
  current,
  eventLabel,
}: {
  eventId: string;
  current: Status | null;
  eventLabel: string;
}) {
  const [optimistic, setOptimistic] = useOptimistic<Status | null, Status>(
    current,
    (_s, next) => next,
  );
  const [pending, startTransition] = useTransition();

  return (
    <div
      role="radiogroup"
      aria-label={`Your availability for ${eventLabel}`}
      className="flex flex-wrap gap-1.5"
    >
      {OPTIONS.map((o) => {
        const selected = optimistic === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setOptimistic(o.value);
                const fd = new FormData();
                fd.set("event_id", eventId);
                fd.set("status", o.value);
                await setAttendance(fd);
              })
            }
            className={cn(
              "border px-2.5 py-1 text-xs font-semibold tracking-wide uppercase transition-colors disabled:cursor-wait",
              selected
                ? o.active
                : "border-rsc-line text-rsc-muted hover:border-rsc-silver hover:text-white",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
