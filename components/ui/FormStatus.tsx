"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { Button } from "./Button";
import { type ActionState, idle } from "@/lib/actions";
import { cn } from "@/lib/utils";

type FormAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * Runs a Server Action from onSubmit inside a transition. Unlike <form action>,
 * this doesn't auto-reset the form, so input survives validation errors.
 */
export function useFormAction(
  action: FormAction,
  opts: {
    initial?: ActionState;
    resetOnSuccess?: boolean;
    transform?: (formData: FormData) => void;
  } = {},
) {
  const [state, dispatch, pending] = useActionState(action, opts.initial ?? idle);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (opts.resetOnSuccess && state.ok) ref.current?.reset();
  }, [state, opts.resetOnSuccess]);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(
      event.currentTarget,
      (event.nativeEvent as SubmitEvent).submitter,
    );
    opts.transform?.(formData);
    startTransition(() => dispatch(formData));
  };

  return { state, pending, onSubmit, ref };
}

export function SubmitButton({
  children,
  pending,
  pendingLabel = "Saving…",
  ...props
}: React.ComponentProps<typeof Button> & { pending: boolean; pendingLabel?: string }) {
  return (
    <Button type="submit" disabled={pending || props.disabled} aria-busy={pending} {...props}>
      {pending ? pendingLabel : children}
    </Button>
  );
}

export function FormMessage({
  state,
  className,
  compact = false,
}: {
  state: ActionState;
  className?: string;
  compact?: boolean;
}) {
  if (!state.message) return null;
  if (compact) {
    return (
      <p
        role={state.ok ? "status" : "alert"}
        className={cn("text-xs", state.ok ? "text-rsc-success" : "text-rsc-danger", className)}
      >
        {state.message}
      </p>
    );
  }
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={cn(
        "border px-4 py-3 text-sm",
        state.ok
          ? "border-rsc-success/40 bg-rsc-success/10 text-rsc-success"
          : "border-rsc-danger/40 bg-rsc-danger/10 text-rsc-danger",
        className,
      )}
    >
      {state.message}
    </p>
  );
}

/**
 * Generic wrapper for server-rendered forms: children are plain inputs and
 * submit buttons; this adds pending state, messages, and optional confirm.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  confirmMessage,
  compact = false,
  hideSuccess = false,
}: {
  action: FormAction;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  confirmMessage?: string;
  compact?: boolean;
  hideSuccess?: boolean;
}) {
  const { state, pending, onSubmit, ref } = useFormAction(action, { resetOnSuccess });
  return (
    <form
      ref={ref}
      className={className}
      onSubmit={(e) => {
        if (confirmMessage && !window.confirm(confirmMessage)) {
          e.preventDefault();
          return;
        }
        onSubmit(e);
      }}
    >
      <fieldset disabled={pending} aria-busy={pending} className="contents">
        {children}
      </fieldset>
      {!(hideSuccess && state.ok) && <FormMessage state={state} compact={compact} />}
    </form>
  );
}
