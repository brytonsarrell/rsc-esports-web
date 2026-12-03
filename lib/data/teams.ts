import "server-only";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Record3 = { wins: number; losses: number; draws: number };

export function formatRecord(r: Record3 | undefined) {
  if (!r) return "0-0";
  return r.draws > 0 ? `${r.wins}-${r.losses}-${r.draws}` : `${r.wins}-${r.losses}`;
}

export async function getRecords(teamIds?: string[]) {
  const supabase = await createClient();
  let q = supabase.from("team_records").select("team_id, wins, losses, draws");
  if (teamIds) q = q.in("team_id", teamIds);
  const { data } = await q;
  return new Map(
    (data ?? []).map((r) => [
      r.team_id,
      { wins: r.wins ?? 0, losses: r.losses ?? 0, draws: r.draws ?? 0 },
    ]),
  );
}

/** Teams sorted alphabetically — never by record (no standings, style guide §6). */
export async function getTeams() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("teams")
    .select(
      "id, slug, name, tagline, logo_path, active, division_id, divisions(name, short_name, sort)",
    )
    .order("name");
  return data ?? [];
}

export async function getTeamBySlug(slug: string) {
  const supabase = await createClient();
  const { data: team } = await supabase
    .from("teams")
    .select(
      "id, slug, name, tagline, about, logo_path, active, division_id, divisions(name, short_name)",
    )
    .eq("slug", slug)
    .maybeSingle();
  if (!team) notFound();
  return team;
}

export async function getRoster(teamId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("team_members")
    .select("user_id, slot, in_game_role, is_captain, joined_at, profiles(username)")
    .eq("team_id", teamId);
  return (data ?? [])
    .map((m) => ({ ...m, username: m.profiles?.username ?? "Unknown" }))
    .sort(
      (a, b) => Number(b.is_captain) - Number(a.is_captain) || a.username.localeCompare(b.username),
    );
}
