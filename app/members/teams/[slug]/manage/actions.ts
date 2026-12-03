"use server";

import { refresh, updateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { type ActionState, formString, fromDbError, fromZodError } from "@/lib/actions";
import { requireTeamManager } from "@/lib/auth/viewer";
import { PUBLIC_METRICS_TAG } from "@/lib/data/public";
import { createClient } from "@/lib/supabase/server";
import {
  achievementSchema,
  announcementSchema,
  eventSchema,
  resultSchema,
} from "@/lib/validation/schemas";
import { removeFromVoice } from "@/lib/voice/livekit";

/**
 * Captain tools (style guide §5). Every action re-checks that the caller
 * captains this team (or is an Owner) before touching data; RLS and the
 * roster RPCs enforce the same rule again in the database.
 */
async function managerFor(formData: FormData) {
  const teamId = z.guid().parse(formString(formData, "team_id"));
  await requireTeamManager(teamId);
  return { teamId, supabase: await createClient() };
}

const uuid = (fd: FormData, key: string) => z.guid().parse(formString(fd, key));
const slot = z.enum(["starter", "substitute"]);

// ---------------------------------------------------------------- roster
export async function rosterAdd(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { teamId, supabase } = await managerFor(formData);
  const userId = formString(formData, "user_id");
  if (!z.guid().safeParse(userId).success) return { ok: false, message: "Choose a member to add." };
  const { error } = await supabase.rpc("roster_add", {
    p_team: teamId,
    p_user: userId,
    p_slot: slot.parse(formString(formData, "slot") || "substitute"),
    p_role: formString(formData, "in_game_role").slice(0, 32) || undefined,
  });
  if (error) return fromDbError(error);
  updateTag(PUBLIC_METRICS_TAG);
  refresh();
  return { ok: true, message: "Player added to the roster." };
}

export async function rosterRemove(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { teamId, supabase } = await managerFor(formData);
  const userId = uuid(formData, "user_id");
  const { error } = await supabase.rpc("roster_remove", { p_team: teamId, p_user: userId });
  if (error) return fromDbError(error);
  // Off the roster means out of team comms, even mid-call.
  const { data: voice } = await supabase
    .from("channels")
    .select("id")
    .eq("team_id", teamId)
    .eq("kind", "voice");
  const voiceIds = (voice ?? []).map((c) => c.id);
  after(() => removeFromVoice(userId, voiceIds));
  updateTag(PUBLIC_METRICS_TAG);
  refresh();
  return { ok: true };
}

export async function rosterSetSlot(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { teamId, supabase } = await managerFor(formData);
  const { error } = await supabase.rpc("roster_set_slot", {
    p_team: teamId,
    p_user: uuid(formData, "user_id"),
    p_slot: slot.parse(formString(formData, "slot")),
  });
  if (error) return fromDbError(error);
  refresh();
  return { ok: true };
}

export async function rosterSetRole(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { teamId, supabase } = await managerFor(formData);
  const role = formString(formData, "in_game_role");
  if (role.length > 32) return { ok: false, message: "Roles are limited to 32 characters." };
  const { error } = await supabase.rpc("roster_set_role", {
    p_team: teamId,
    p_user: uuid(formData, "user_id"),
    p_role: role,
  });
  if (error) return fromDbError(error);
  refresh();
  return { ok: true, message: "Role updated." };
}

// ---------------------------------------------------------------- schedule
export async function createEvent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { teamId, supabase } = await managerFor(formData);
  const parsed = eventSchema.safeParse({
    kind: formString(formData, "kind"),
    title: formString(formData, "title"),
    opponent: formString(formData, "opponent"),
    starts_at: formString(formData, "starts_at"),
    notes: formString(formData, "notes"),
  });
  if (!parsed.success) return fromZodError(parsed.error);
  const { error } = await supabase.from("team_events").insert({ team_id: teamId, ...parsed.data });
  if (error) return fromDbError(error, "Couldn’t schedule the event.");
  refresh();
  return { ok: true, message: "Event scheduled." };
}

export async function deleteEvent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { teamId, supabase } = await managerFor(formData);
  const { error } = await supabase
    .from("team_events")
    .delete()
    .eq("id", uuid(formData, "event_id"))
    .eq("team_id", teamId);
  if (error) return fromDbError(error);
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------- results
export async function recordResult(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { teamId, supabase } = await managerFor(formData);
  const eventId = uuid(formData, "event_id");
  const parsed = resultSchema.safeParse({
    outcome: formString(formData, "outcome"),
    result: formString(formData, "result"),
    team_score: formString(formData, "team_score"),
    opponent_score: formString(formData, "opponent_score"),
    placement: formString(formData, "placement"),
  });
  if (!parsed.success) return fromZodError(parsed.error);

  const { data: event } = await supabase
    .from("team_events")
    .select("kind")
    .eq("id", eventId)
    .eq("team_id", teamId)
    .maybeSingle();
  if (!event) return { ok: false, message: "Event not found." };

  const r = parsed.data;
  const completed = r.outcome === "completed";
  const isTraining = event.kind === "training";
  const { error } = await supabase
    .from("team_events")
    .update({
      status: r.outcome,
      result: completed && !isTraining ? r.result : null,
      team_score: completed && !isTraining ? r.team_score : null,
      opponent_score: completed && !isTraining ? r.opponent_score : null,
      placement: completed && event.kind === "tournament" ? r.placement : null,
    })
    .eq("id", eventId)
    .eq("team_id", teamId);
  if (error) return fromDbError(error, "Couldn’t save the result.");
  refresh();
  return { ok: true, message: completed ? "Result recorded." : "Event marked cancelled." };
}

export async function reopenEvent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { teamId, supabase } = await managerFor(formData);
  const { error } = await supabase
    .from("team_events")
    .update({
      status: "scheduled",
      result: null,
      team_score: null,
      opponent_score: null,
      placement: null,
    })
    .eq("id", uuid(formData, "event_id"))
    .eq("team_id", teamId);
  if (error) return fromDbError(error);
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------- announcements
export async function postAnnouncement(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { teamId, supabase } = await managerFor(formData);
  const parsed = announcementSchema.safeParse({ body: formString(formData, "body") });
  if (!parsed.success) return fromZodError(parsed.error);
  const { error } = await supabase
    .from("team_announcements")
    .insert({ team_id: teamId, body: parsed.data.body });
  if (error) return fromDbError(error);
  refresh();
  return { ok: true, message: "Announcement posted to your team." };
}

export async function deleteAnnouncement(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { teamId, supabase } = await managerFor(formData);
  const { error } = await supabase
    .from("team_announcements")
    .delete()
    .eq("id", uuid(formData, "id"))
    .eq("team_id", teamId);
  if (error) return fromDbError(error);
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------- achievements
export async function addAchievement(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { teamId, supabase } = await managerFor(formData);
  const parsed = achievementSchema.safeParse({
    title: formString(formData, "title"),
    placement: formString(formData, "placement"),
    achieved_on: formString(formData, "achieved_on"),
  });
  if (!parsed.success) return fromZodError(parsed.error);
  const { error } = await supabase
    .from("team_achievements")
    .insert({ team_id: teamId, ...parsed.data });
  if (error) return fromDbError(error);
  refresh();
  return { ok: true, message: "Achievement recorded." };
}

export async function deleteAchievement(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { teamId, supabase } = await managerFor(formData);
  const { error } = await supabase
    .from("team_achievements")
    .delete()
    .eq("id", uuid(formData, "id"))
    .eq("team_id", teamId);
  if (error) return fromDbError(error);
  refresh();
  return { ok: true };
}
