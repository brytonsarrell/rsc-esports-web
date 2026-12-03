import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import type { Enums } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

export type Viewer = {
  id: string;
  username: string;
  status: Enums<"membership_status">;
  role: Enums<"site_role">;
  /** Team ids where the viewer is on the roster. */
  teamIds: string[];
  /** Team ids the viewer captains. */
  captainOf: string[];
};

/**
 * Data Access Layer entry point: the signed-in user and their RSC standing.
 * Deduplicated per request with React `cache`. Returns null when signed out.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return null;

  const [{ data: profile }, { data: membership }, { data: roster }] = await Promise.all([
    supabase.from("profiles").select("username").eq("id", userId).maybeSingle(),
    supabase.from("memberships").select("status, site_role").eq("user_id", userId).maybeSingle(),
    supabase.from("team_members").select("team_id, is_captain").eq("user_id", userId),
  ]);

  if (!profile || !membership) return null;

  return {
    id: userId,
    username: profile.username,
    status: membership.status,
    role: membership.site_role,
    teamIds: (roster ?? []).map((r) => r.team_id),
    captainOf: (roster ?? []).filter((r) => r.is_captain).map((r) => r.team_id),
  };
});

/** Any approved RSC member. Pending/rejected → /apply, removed → /no-access. */
export async function requireMember(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (viewer.status === "pending" || viewer.status === "rejected") redirect("/apply");
  if (viewer.status !== "approved") redirect("/no-access");
  return viewer;
}

export async function requireAdminOrOwner(): Promise<Viewer> {
  const viewer = await requireMember();
  if (!isAdminOrOwner(viewer)) notFound();
  return viewer;
}

export async function requireOwner(): Promise<Viewer> {
  const viewer = await requireMember();
  if (viewer.role !== "owner") notFound();
  return viewer;
}

export async function requireTeamManager(teamId: string): Promise<Viewer> {
  const viewer = await requireMember();
  if (!canManageTeam(viewer, teamId)) notFound();
  return viewer;
}

export function isAdminOrOwner(viewer: Pick<Viewer, "role">) {
  return viewer.role === "admin" || viewer.role === "owner";
}

export function canManageTeam(viewer: Pick<Viewer, "role" | "captainOf">, teamId: string) {
  return viewer.role === "owner" || viewer.captainOf.includes(teamId);
}
