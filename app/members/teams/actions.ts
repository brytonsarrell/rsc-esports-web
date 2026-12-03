"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { formString } from "@/lib/actions";
import { requireMember } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";

const attendanceInput = z.object({
  event_id: z.guid(),
  status: z.enum(["attending", "tentative", "unavailable"]),
});

/**
 * A player marks their own availability for an upcoming event. RLS enforces
 * "own row, own team, event still upcoming"; the DB trigger notifies the captain.
 */
export async function setAttendance(
  formData: FormData,
): Promise<{ ok: boolean; message?: string }> {
  const viewer = await requireMember();
  const parsed = attendanceInput.safeParse({
    event_id: formString(formData, "event_id"),
    status: formString(formData, "status"),
  });
  if (!parsed.success) return { ok: false, message: "Invalid response." };

  const supabase = await createClient();
  const { event_id, status } = parsed.data;

  const { data: updated, error: updateError } = await supabase
    .from("attendance")
    .update({ status })
    .eq("event_id", event_id)
    .eq("user_id", viewer.id)
    .select("event_id");

  if (updateError) return { ok: false, message: "Couldn’t save your response." };

  if (!updated || updated.length === 0) {
    const { error } = await supabase
      .from("attendance")
      .insert({ event_id, user_id: viewer.id, status });
    if (error && error.code !== "23505")
      return { ok: false, message: "This event is no longer open for responses." };
  }

  refresh();
  return { ok: true };
}
