"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { type ActionState, formString, fromDbError, fromZodError } from "@/lib/actions";
import { requireAdminOrOwner, requireOwner } from "@/lib/auth/viewer";
import { PUBLIC_METRICS_TAG } from "@/lib/data/public";
import { createClient } from "@/lib/supabase/server";
import { channelSchema, feedPostSchema, teamSchema, validateImage } from "@/lib/validation/schemas";
import { closeVoiceRooms, removeFromVoice } from "@/lib/voice/livekit";

const id = (fd: FormData, key = "id") => z.guid().parse(formString(fd, key));
const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// ---------------------------------------------------------------- applications (Owners + Admins)
export async function approveApplication(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdminOrOwner();
  const supabase = await createClient();
  const { error } = await supabase.rpc("approve_application", { p_application: id(formData) });
  if (error) return fromDbError(error);
  updateTag(PUBLIC_METRICS_TAG);
  refresh();
  return { ok: true, message: "Approved. They now have member access." };
}

export async function rejectApplication(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdminOrOwner();
  const supabase = await createClient();
  const { error } = await supabase.rpc("reject_application", {
    p_application: id(formData),
    p_note: formString(formData, "note").slice(0, 500) || undefined,
  });
  if (error) return fromDbError(error);
  refresh();
  return { ok: true, message: "Application declined." };
}

// ---------------------------------------------------------------- members
export async function setMembership(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireOwner();
  const status = z
    .enum(["pending", "approved", "rejected", "removed"])
    .parse(formString(formData, "status"));
  const role = z.enum(["member", "admin", "owner"]).parse(formString(formData, "role"));
  const userId = id(formData, "user_id");
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_membership", {
    p_user: userId,
    p_status: status,
    p_role: role,
  });
  if (error) return fromDbError(error);
  if (status !== "approved") {
    // No longer a member: drop them from any voice call they're still in.
    const { data: voice } = await supabase.from("channels").select("id").eq("kind", "voice");
    const voiceIds = (voice ?? []).map((c) => c.id);
    after(() => removeFromVoice(userId, voiceIds));
  }
  updateTag(PUBLIC_METRICS_TAG);
  refresh();
  return { ok: true, message: "Saved." };
}

export async function setMemberDivisions(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdminOrOwner();
  const userId = id(formData, "user_id");
  const divisionIds = formData
    .getAll("division_ids")
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n > 0);
  const supabase = await createClient();
  const { error: delError } = await supabase
    .from("member_divisions")
    .delete()
    .eq("user_id", userId);
  if (delError) return fromDbError(delError);
  if (divisionIds.length) {
    const { error } = await supabase
      .from("member_divisions")
      .insert(divisionIds.map((division_id) => ({ user_id: userId, division_id })));
    if (error) return fromDbError(error);
  }
  updateTag(PUBLIC_METRICS_TAG);
  refresh();
  return { ok: true, message: "Divisions saved." };
}

// ---------------------------------------------------------------- teams (Owners)
function parseTeam(formData: FormData) {
  return teamSchema.safeParse({
    name: formString(formData, "name"),
    slug: formString(formData, "slug"),
    division_id: formString(formData, "division_id"),
    tagline: formString(formData, "tagline"),
    about: formString(formData, "about"),
    active: formData.get("active") === "on",
  });
}

export async function createTeam(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireOwner();
  const parsed = parseTeam(formData);
  if (!parsed.success) return fromZodError(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("teams").insert(parsed.data).select("id").single();
  if (error?.code === "23505")
    return { ok: false, message: "That URL slug is already used by another team." };
  if (error) return fromDbError(error);
  updateTag(PUBLIC_METRICS_TAG);
  redirect(`/members/admin/teams/${data.id}`);
}

export async function updateTeam(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireOwner();
  const teamId = id(formData, "team_id");
  const parsed = parseTeam(formData);
  if (!parsed.success) return fromZodError(parsed.error);

  const logo = formData.get("logo");
  const file = logo instanceof File && logo.size > 0 ? logo : null;
  const imageError = validateImage(file);
  if (imageError) return { ok: false, message: imageError };

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("teams")
    .select("logo_path")
    .eq("id", teamId)
    .maybeSingle();
  if (!current) return { ok: false, message: "Team not found." };

  let logoPath = current.logo_path;
  if (file) {
    const path = `${teamId}/${crypto.randomUUID()}.${EXT[file.type]}`;
    const { error } = await supabase.storage
      .from("team-logos")
      .upload(path, file, { contentType: file.type });
    if (error) return { ok: false, message: "Couldn’t upload the logo." };
    logoPath = path;
  } else if (formData.get("remove_logo") === "on") {
    logoPath = null;
  }

  const { error } = await supabase
    .from("teams")
    .update({ ...parsed.data, logo_path: logoPath })
    .eq("id", teamId);
  if (error?.code === "23505")
    return { ok: false, message: "That URL slug is already used by another team." };
  if (error) return fromDbError(error);
  if (current.logo_path && current.logo_path !== logoPath) {
    await supabase.storage.from("team-logos").remove([current.logo_path]);
  }
  updateTag(PUBLIC_METRICS_TAG);
  refresh();
  return { ok: true, message: "Team saved." };
}

export async function assignCaptain(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireOwner();
  const userId = formString(formData, "user_id");
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_team_captain", {
    p_team: id(formData, "team_id"),
    p_user: userId === "" ? (null as unknown as string) : z.guid().parse(userId),
  });
  if (error) return fromDbError(error);
  updateTag(PUBLIC_METRICS_TAG);
  refresh();
  return { ok: true, message: userId ? "Captain assigned." : "Captain cleared." };
}

export async function deleteTeam(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireOwner();
  const teamId = id(formData, "team_id");
  const supabase = await createClient();
  // Team channels are deleted with the team; close their voice rooms too.
  const { data: voice } = await supabase
    .from("channels")
    .select("id")
    .eq("team_id", teamId)
    .eq("kind", "voice");
  const voiceIds = (voice ?? []).map((c) => c.id);
  const { error } = await supabase.from("teams").delete().eq("id", teamId);
  if (error) return fromDbError(error);
  after(() => closeVoiceRooms(voiceIds));
  updateTag(PUBLIC_METRICS_TAG);
  redirect("/members/admin/teams");
}

// ---------------------------------------------------------------- activity feed (Owners only)
export async function savePost(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireOwner();
  const parsed = feedPostSchema.safeParse({
    title: formString(formData, "title"),
    body: formString(formData, "body"),
  });
  if (!parsed.success) return fromZodError(parsed.error);
  const supabase = await createClient();
  const postId = formString(formData, "id");
  const { error } = postId
    ? await supabase.from("feed_posts").update(parsed.data).eq("id", z.guid().parse(postId))
    : await supabase.from("feed_posts").insert(parsed.data);
  if (error) return fromDbError(error);
  refresh();
  return { ok: true, message: postId ? "Post updated." : "Post published." };
}

export async function deletePost(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireOwner();
  const supabase = await createClient();
  const { error } = await supabase.from("feed_posts").delete().eq("id", id(formData));
  if (error) return fromDbError(error);
  refresh();
  return { ok: true };
}

/** Restoring resets live_since so the 90-day clock starts again. */
export async function restorePost(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireOwner();
  const supabase = await createClient();
  const { error } = await supabase
    .from("feed_posts")
    .update({ archived_at: null, live_since: new Date().toISOString() })
    .eq("id", id(formData));
  if (error) return fromDbError(error);
  refresh();
  return { ok: true, message: "Restored to the feed." };
}

// ---------------------------------------------------------------- settings (Owners)
export async function toggleDivision(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireOwner();
  const supabase = await createClient();
  const { error } = await supabase
    .from("divisions")
    .update({ active: formString(formData, "active") === "true" })
    .eq("id", Number(formString(formData, "division_id")));
  if (error) return fromDbError(error);
  updateTag(PUBLIC_METRICS_TAG);
  refresh();
  return { ok: true };
}

export async function addGamingRole(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireOwner();
  const name = z
    .string()
    .trim()
    .min(2, "Role names need at least 2 characters.")
    .max(32)
    .safeParse(formString(formData, "name"));
  if (!name.success) return fromZodError(name.error);
  const supabase = await createClient();
  const { error } = await supabase.from("gaming_roles").insert({ name: name.data, sort: 100 });
  if (error?.code === "23505") return { ok: false, message: "That role already exists." };
  if (error) return fromDbError(error);
  refresh();
  return { ok: true, message: "Role added." };
}

export async function removeGamingRole(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const supabase = await createClient();
  const { error } = await supabase
    .from("gaming_roles")
    .delete()
    .eq("id", Number(formString(formData, "id")));
  if (error) return fromDbError(error);
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------- channels (Owners; org-wide only)
// Team channels are created and removed with their team, so they aren't edited here.
function channelSaveError(error: Parameters<typeof fromDbError>[0]): ActionState {
  if (error?.code === "23505") {
    const message = "A channel with that name already exists.";
    return { ok: false, message, fieldErrors: { name: [message] } };
  }
  return fromDbError(error, "Couldn’t save the channel.");
}

export async function createChannel(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireOwner();
  const parsed = channelSchema.safeParse({
    kind: formString(formData, "kind"),
    name: formString(formData, "name"),
    topic: formString(formData, "topic"),
  });
  if (!parsed.success) return fromZodError(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.from("channels").insert({ ...parsed.data, sort: 10 });
  if (error) return channelSaveError(error);
  refresh();
  return { ok: true, message: "Channel created." };
}

export async function updateChannel(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireOwner();
  const channelId = id(formData, "channel_id");
  const supabase = await createClient();
  const { data: channel } = await supabase
    .from("channels")
    .select("kind")
    .eq("id", channelId)
    .is("team_id", null)
    .maybeSingle();
  if (!channel) return { ok: false, message: "Channel not found." };

  const parsed = channelSchema.safeParse({
    kind: channel.kind,
    name: formString(formData, "name"),
    topic: formString(formData, "topic"),
  });
  if (!parsed.success) return fromZodError(parsed.error);
  const { error } = await supabase
    .from("channels")
    .update({ name: parsed.data.name, topic: parsed.data.topic })
    .eq("id", channelId);
  if (error) return channelSaveError(error);
  refresh();
  return { ok: true, message: "Saved." };
}

export async function deleteChannel(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireOwner();
  const channelId = id(formData, "channel_id");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("channels")
    .delete()
    .eq("id", channelId)
    .is("team_id", null)
    .select("kind");
  if (error) return fromDbError(error);
  if (!data || data.length === 0) return { ok: false, message: "Channel not found." };
  if (data[0].kind === "voice") after(() => closeVoiceRooms([channelId]));
  refresh();
  return { ok: true, message: "Channel deleted." };
}
