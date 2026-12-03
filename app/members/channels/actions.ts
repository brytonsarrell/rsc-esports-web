"use server";

import { z } from "zod";
import { fromDbError } from "@/lib/actions";
import { requireMember } from "@/lib/auth/viewer";
import { type ChatMessage, getMessages } from "@/lib/data/channels";
import { createClient } from "@/lib/supabase/server";
import { messageSchema } from "@/lib/validation/schemas";
import { mintVoiceToken, voiceConfig } from "@/lib/voice/livekit";

/**
 * Chat and voice actions, called directly from the channel UI (not forms).
 * Each re-checks membership; RLS decides which channels the caller can read,
 * post in, or delete from.
 */
export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const fail = (error: string) => ({ ok: false, error }) as const;
const channelId = z.guid();
const timestamp = z.iso.datetime({ offset: true });

export async function sendMessage(channel: string, body: string): Promise<Result<ChatMessage>> {
  const viewer = await requireMember();
  const id = channelId.safeParse(channel);
  if (!id.success) return fail("Channel not found.");
  const parsed = messageSchema.safeParse({ body });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check your message.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("channel_messages")
    .insert({ channel_id: id.data, body: parsed.data.body })
    .select("id, body, created_at, author_id")
    .single();
  if (error) {
    return fail(fromDbError(error, "Couldn’t send that message.").message ?? "Couldn’t send.");
  }
  return {
    ok: true,
    data: {
      id: data.id,
      body: data.body,
      createdAt: data.created_at,
      authorId: data.author_id,
      author: viewer.username,
    },
  };
}

export async function deleteMessage(message: string): Promise<Result<null>> {
  await requireMember();
  const id = z.guid().safeParse(message);
  if (!id.success) return fail("Message not found.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("channel_messages")
    .delete()
    .eq("id", id.data)
    .select("id");
  if (error) return fail(fromDbError(error).message ?? "Couldn’t delete that message.");
  if (!data || data.length === 0) return fail("You can’t delete that message.");
  return { ok: true, data: null };
}

/** Older history (`before`) or messages missed while disconnected (`after`). */
export async function loadMessages(
  channel: string,
  cursor: { before?: string; after?: string },
): Promise<Result<{ messages: ChatMessage[]; hasMore: boolean }>> {
  await requireMember();
  const id = channelId.safeParse(channel);
  const before = cursor.before ? timestamp.safeParse(cursor.before) : null;
  const after = cursor.after ? timestamp.safeParse(cursor.after) : null;
  if (!id.success || before?.success === false || after?.success === false) {
    return fail("Couldn’t load messages.");
  }
  return {
    ok: true,
    data: await getMessages(id.data, { before: before?.data, after: after?.data }),
  };
}

/** A LiveKit token for one voice channel, issued only if RLS shows it to the caller. */
export async function joinVoice(channel: string): Promise<Result<{ url: string; token: string }>> {
  const viewer = await requireMember();
  const config = voiceConfig();
  if (!config) return fail("Voice isn’t set up on this site yet.");
  const id = channelId.safeParse(channel);
  if (!id.success) return fail("Channel not found.");

  const supabase = await createClient();
  const { data } = await supabase
    .from("channels")
    .select("id, kind")
    .eq("id", id.data)
    .maybeSingle();
  if (!data || data.kind !== "voice") return fail("Channel not found.");

  const token = await mintVoiceToken(config, {
    channelId: data.id,
    userId: viewer.id,
    username: viewer.username,
  });
  return { ok: true, data: { url: config.url, token } };
}
