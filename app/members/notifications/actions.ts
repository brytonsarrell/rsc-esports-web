"use server";

import { refresh } from "next/cache";
import type { ActionState } from "@/lib/actions";
import { requireMember } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";

export async function markAllRead(_prev: ActionState, _formData: FormData): Promise<ActionState> {
  const viewer = await requireMember();
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", viewer.id)
    .is("read_at", null);
  if (error) return { ok: false, message: "Couldn’t update notifications." };
  refresh();
  return { ok: true };
}
