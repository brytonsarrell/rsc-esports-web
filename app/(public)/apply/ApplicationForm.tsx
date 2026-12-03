"use client";

import { Checkbox, Field, Input, Textarea } from "@/components/ui/Form";
import { FormMessage, SubmitButton, useFormAction } from "@/components/ui/FormStatus";
import type { ApplicationQuestion } from "@/content/recruitment";
import { submitApplication } from "./actions";

export function ApplicationForm({
  username,
  divisions,
  questions,
}: {
  username: string;
  divisions: { id: number; name: string }[];
  questions: ApplicationQuestion[];
}) {
  const { state, pending, onSubmit } = useFormAction(submitApplication);
  const err = state.fieldErrors ?? {};

  return (
    <form onSubmit={onSubmit} className="space-y-8" noValidate>
      <Field
        label="RSC username"
        htmlFor="username"
        hint="This is how other members will see you. You can change it later."
        errors={err.username}
      >
        <Input
          id="username"
          name="username"
          defaultValue={username}
          required
          minLength={3}
          maxLength={24}
          invalid={!!err.username}
          autoComplete="nickname"
        />
      </Field>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold tracking-wide text-rsc-silver">
          Which divisions are you interested in?
        </legend>
        <div className="flex flex-wrap gap-6">
          {divisions.map((d) => (
            <Checkbox key={d.id} name="division_ids" value={d.id} label={d.name} />
          ))}
        </div>
        {err.division_ids && <p className="text-sm text-rsc-danger">{err.division_ids[0]}</p>}
      </fieldset>

      <Checkbox name="competitive_interest" label="I’m interested in competing on an RSC team" />

      {questions.map((q) => (
        <Field
          key={q.id}
          label={q.label}
          htmlFor={`q_${q.id}`}
          hint={q.hint}
          errors={err[`q_${q.id}`]}
        >
          <Textarea
            id={`q_${q.id}`}
            name={`q_${q.id}`}
            maxLength={q.maxLength}
            required={q.required}
            invalid={!!err[`q_${q.id}`]}
            rows={4}
          />
        </Field>
      ))}

      <FormMessage state={state} />
      <SubmitButton pending={pending} size="lg" pendingLabel="Submitting…">
        Submit application
      </SubmitButton>
    </form>
  );
}
