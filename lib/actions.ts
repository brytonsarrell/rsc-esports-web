import type { PostgrestError } from "@supabase/supabase-js";
import type { z } from "zod";

/** Shape returned by every form Server Action (consumed with useActionState). */
export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export const idle: ActionState = { ok: false };

export function fromZodError(error: z.ZodError): ActionState {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return { ok: false, message: error.issues[0]?.message ?? "Please check the form.", fieldErrors };
}

const RPC_MESSAGE_CODES = new Set(["42501", "P0002", "22023", "23505"]);

/**
 * Turns a database error into a message that is safe to show. Our RPCs raise
 * friendly messages; raw RLS/constraint errors get a generic explanation.
 */
export function fromDbError(
  error: PostgrestError | null,
  fallback = "Something went wrong.",
): ActionState {
  if (!error) return { ok: false, message: fallback };
  const raw = error.message ?? "";
  if (raw.includes("row-level security") || raw.startsWith("permission denied")) {
    return { ok: false, message: "You don’t have permission to do that." };
  }
  if (error.code === "23505" && raw.includes("profiles_username_key")) {
    return {
      ok: false,
      message: "That username is taken.",
      fieldErrors: { username: ["That username is taken."] },
    };
  }
  if (error.code === "23514") {
    return { ok: false, message: "Some values aren’t allowed. Check the form and try again." };
  }
  if (error.code && RPC_MESSAGE_CODES.has(error.code) && raw.length < 200) {
    return { ok: false, message: raw };
  }
  return { ok: false, message: fallback };
}

export function formString(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function formOptional(form: FormData, key: string): string | null {
  const value = formString(form, key);
  return value === "" ? null : value;
}
