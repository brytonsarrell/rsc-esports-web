"use client";

import { useState } from "react";
import { Field, Input, Select, Textarea } from "@/components/ui/Form";
import { FormMessage, SubmitButton, useFormAction } from "@/components/ui/FormStatus";
import type { ActionState } from "@/lib/actions";

export function EventForm({
  teamId,
  action,
}: {
  teamId: string;
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
}) {
  const [kind, setKind] = useState("scrim");
  const { state, pending, onSubmit, ref } = useFormAction(action, {
    resetOnSuccess: true,
    // <input type="datetime-local"> has no zone; convert using the captain's browser time zone.
    transform: (fd) => {
      const local = String(fd.get("starts_local") ?? "");
      fd.set("starts_at", local ? new Date(local).toISOString() : "");
    },
  });
  const err = state.fieldErrors ?? {};

  return (
    <form ref={ref} onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="team_id" value={teamId} />
      <Field label="Type" htmlFor="kind">
        <Select id="kind" name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="scrim">Scrim</option>
          <option value="match">Match</option>
          <option value="tournament">Tournament</option>
          <option value="training">Training</option>
        </Select>
      </Field>
      <Field label="Title" htmlFor="title" errors={err.title}>
        <Input
          id="title"
          name="title"
          required
          maxLength={80}
          placeholder={kind === "training" ? "e.g. VOD review" : "e.g. League Week 6"}
          invalid={!!err.title}
        />
      </Field>
      {kind !== "training" && (
        <Field label="Opponent (optional)" htmlFor="opponent" errors={err.opponent}>
          <Input id="opponent" name="opponent" maxLength={60} />
        </Field>
      )}
      <Field label="Date & time (your local time)" htmlFor="starts_local" errors={err.starts_at}>
        <Input
          id="starts_local"
          name="starts_local"
          type="datetime-local"
          required
          invalid={!!err.starts_at}
        />
      </Field>
      <Field label="Notes (optional)" htmlFor="notes" errors={err.notes}>
        <Textarea id="notes" name="notes" maxLength={500} rows={3} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="w-full" pendingLabel="Scheduling…">
        Schedule event
      </SubmitButton>
    </form>
  );
}
