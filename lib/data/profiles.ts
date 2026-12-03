import "server-only";
import { createClient } from "@/lib/supabase/server";

/** An approved member's profile by username (case-insensitive). Former/pending members are not returned. */
export async function getMemberProfile(username: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select(
      "id, username, bio, avatar_path, twitch_url, kick_url, instagram_url, preferred_role_id, gaming_roles(name), memberships!memberships_user_id_fkey!inner(status)",
    )
    .eq("username", username)
    .eq("memberships.status", "approved")
    .maybeSingle();
  return data;
}
