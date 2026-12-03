"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ActionState } from "@/lib/actions";
import { formString } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";
import { site } from "@/content/site";
import { safeNextPath } from "@/lib/utils";

async function requestOrigin() {
  const h = await headers();
  return h.get("origin") ?? site.url;
}

export async function signInWithDiscord(formData: FormData) {
  const next = safeNextPath(formString(formData, "next"));
  const supabase = await createClient();
  const origin = await requestOrigin();

  // Supabase validates redirectTo against the project's allow-list.
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "discord",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      scopes: "identify email",
    },
  });

  if (error || !data.url) redirect("/login?error=oauth");
  redirect(data.url);
}

/**
 * Local development / E2E only: email + password for seeded test accounts.
 * Disabled unless NEXT_PUBLIC_ENABLE_DEV_LOGIN=true. Production Supabase should
 * also have the email provider turned off.
 */
export async function devSignIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (process.env.NEXT_PUBLIC_ENABLE_DEV_LOGIN !== "true") {
    return { ok: false, message: "Developer sign-in is disabled." };
  }
  // Supabase Auth signs in by email, so a bare username (e.g. "admin") maps to the
  // local-only address used by supabase/seeds/default-admin.sql.
  const identifier = formString(formData, "email").toLowerCase();
  const email = identifier.includes("@") ? identifier : `${identifier}@rsc.local`;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: formString(formData, "password"),
  });
  if (error) return { ok: false, message: "Those credentials didn’t work." };
  redirect(safeNextPath(formString(formData, "next")));
}
