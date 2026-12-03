"use client";

import { useState } from "react";
import { Input, Select } from "@/components/ui/Form";
import { FormMessage, SubmitButton, useFormAction } from "@/components/ui/FormStatus";
import type { ActionState } from "@/lib/actions";

export function ResultForm({
  teamId,
  eventId,
  kind,
  action,
}: {
  teamId: string;
  eventId: string;
  kind: "scrim" | "match" | "tournament" | "training";
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
}) {
  const [outcome, setOutcome] = useState("completed");
  const { state, pending, onSubmit } = useFormAction(action);
  const showScore = outcome === "completed" && kind !== "training";

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <input type="hidden" name="team_id" value={teamId} />
      <input type="hidden" name="event_id" value={eventId} />
      <div className="flex flex-wrap items-end gap-3">
        <label className="space-y-1 text-xs font-semibold text-rsc-silver">
          <span className="block">Outcome</span>
          <Select
            name="outcome"
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            className="h-10 w-36 py-1.5 text-sm"
          >
            <option value="completed">Played</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </label>
        {showScore && (
          <>
            <label className="space-y-1 text-xs font-semibold text-rsc-silver">
              <span className="block">Result</span>
              <Select name="result" defaultValue="" className="h-10 w-28 py-1.5 text-sm">
                <option value="">—</option>
                <option value="win">Win</option>
                <option value="loss">Loss</option>
                <option value="draw">Draw</option>
              </Select>
            </label>
            <label className="space-y-1 text-xs font-semibold text-rsc-silver">
              <span className="block">RSC score</span>
              <Input
                name="team_score"
                type="number"
                min={0}
                max={999}
                className="h-10 w-24 py-1.5 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-rsc-silver">
              <span className="block">Opponent</span>
              <Input
                name="opponent_score"
                type="number"
                min={0}
                max={999}
                className="h-10 w-24 py-1.5 text-sm"
              />
            </label>
            {kind === "tournament" && (
              <label className="space-y-1 text-xs font-semibold text-rsc-silver">
                <span className="block">Placement</span>
                <Input
                  name="placement"
                  type="number"
                  min={1}
                  max={999}
                  className="h-10 w-24 py-1.5 text-sm"
                />
              </label>
            )}
          </>
        )}
        <SubmitButton pending={pending} size="sm">
          Save
        </SubmitButton>
      </div>
      <FormMessage state={state} compact />
    </form>
  );
}
