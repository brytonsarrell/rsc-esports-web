"use client";

import { Field, Input } from "@/components/ui/Form";
import { FormMessage, SubmitButton, useFormAction } from "@/components/ui/FormStatus";
import { devSignIn } from "./actions";

export function DevLoginForm({ next }: { next: string }) {
  const { state, pending, onSubmit } = useFormAction(devSignIn);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <Field label="Email or username" htmlFor="dev-email">
        <Input
          id="dev-email"
          name="email"
          type="text"
          autoCapitalize="none"
          spellCheck={false}
          autoComplete="username"
          required
          placeholder="Email or username"
        />
      </Field>
      <Field label="Password" htmlFor="dev-password">
        <Input
          id="dev-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>
      <FormMessage state={state} />
      <SubmitButton
        pending={pending}
        variant="secondary"
        className="w-full"
        pendingLabel="Signing in…"
      >
        Dev sign in
      </SubmitButton>
    </form>
  );
}
