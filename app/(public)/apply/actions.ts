"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { applicationQuestions } from "@/content/recruitment";
import { type ActionState, formString, fromDbError, fromZodError } from "@/lib/actions";
import { getViewer } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { applicationSchema } from "@/lib/validation/schemas";

export async function submitApplication(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/apply");
  if (viewer.status === "approved") redirect("/members");
  if (viewer.status !== "pending") {
    return { ok: false, message: "Your account can’t submit an application right now." };
  }

  const answers: Record<string, string> = {};
  const fieldErrors: Record<string, string[]> = {};
  for (const q of applicationQuestions) {
    const value = formString(formData, `q_${q.id}`);
    if (q.required && value.length === 0) fieldErrors[`q_${q.id}`] = ["This question is required."];
    else if (value.length > q.maxLength)
      fieldErrors[`q_${q.id}`] = [`Keep this under ${q.maxLength} characters.`];
    answers[q.id] = value;
  }

  const parsed = applicationSchema.safeParse({
    username: formString(formData, "username"),
    division_ids: formData.getAll("division_ids"),
    competitive_interest: formData.get("competitive_interest") === "on",
    answers,
  });

  if (!parsed.success || Object.keys(fieldErrors).length) {
    const zodState = parsed.success ? { ok: false, fieldErrors: {} } : fromZodError(parsed.error);
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: { ...zodState.fieldErrors, ...fieldErrors },
    };
  }

  const supabase = await createClient();

  if (parsed.data.username !== viewer.username) {
    const { error } = await supabase
      .from("profiles")
      .update({ username: parsed.data.username })
      .eq("id", viewer.id);
    if (error) return fromDbError(error, "Couldn’t save your username.");
  }

  const { error } = await supabase.from("applications").insert({
    user_id: viewer.id,
    division_ids: parsed.data.division_ids,
    competitive_interest: parsed.data.competitive_interest,
    answers: parsed.data.answers,
  });

  if (error?.code === "23505")
    return { ok: false, message: "You already have an application under review." };
  if (error) return fromDbError(error, "Couldn’t submit your application. Please try again.");

  refresh();
  return { ok: true, message: "Application submitted. RSC leadership will review it soon." };
}
