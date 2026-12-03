/**
 * Promote an existing account to Owner (first-time setup only).
 *
 *   npm run bootstrap-owner -- <rsc-username>
 *
 * The person must have signed in with Discord once so their account exists.
 * Uses SUPABASE_SECRET_KEY (service role) — run it locally against the target
 * project; never expose that key to the browser or commit it.
 */
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

async function main() {
  const username = process.argv[2];
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!username) throw new Error("Usage: npm run bootstrap-owner -- <rsc-username>");
  if (!url || !key)
    throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set.");

  const db = createClient(url, key, { auth: { persistSession: false } });
  const { data: profile, error } = await db
    .from("profiles")
    .select("id, username")
    .eq("username", username)
    .maybeSingle();
  if (error) throw error;
  if (!profile)
    throw new Error(
      `No account named "${username}". Ask them to sign in with Discord once, then retry.`,
    );

  const { error: updateError } = await db
    .from("memberships")
    .update({ status: "approved", site_role: "owner", approved_at: new Date().toISOString() })
    .eq("user_id", profile.id);
  if (updateError) throw updateError;

  console.log(`✓ ${profile.username} is now an approved Owner.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
