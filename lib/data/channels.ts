import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import type { Enums } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

export type ChannelKind = Enums<"channel_kind">;

export type Channel = {
  id: string;
  kind: ChannelKind;
  name: string;
  topic: string | null;
  teamId: string | null;
  teamName: string | null;
};

/** Sidebar section: org-wide channels first, then one section per team. */
export type ChannelGroup = { key: string; label: string; channels: Channel[] };

export type ChatMessage = {
  id: string;
  body: string;
  createdAt: string;
  authorId: string;
  author: string;
};

export const MESSAGE_PAGE_SIZE = 50;

const CHANNEL_COLUMNS = "id, kind, name, topic, team_id, sort, teams(name)";

type ChannelRow = {
  id: string;
  kind: ChannelKind;
  name: string;
  topic: string | null;
  team_id: string | null;
  teams: { name: string } | null;
};

const toChannel = (row: ChannelRow): Channel => ({
  id: row.id,
  kind: row.kind,
  name: row.name,
  topic: row.topic,
  teamId: row.team_id,
  teamName: row.teams?.name ?? null,
});

/** The viewer's channels. RLS hides other teams' channels. Deduplicated per request. */
export const getChannelGroups = cache(async (): Promise<ChannelGroup[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("channels")
    .select(CHANNEL_COLUMNS)
    .order("sort")
    .order("name");

  const channels = (data ?? []).map(toChannel);
  const byKind = (a: Channel, b: Channel) => (a.kind === b.kind ? 0 : a.kind === "text" ? -1 : 1);

  const groups: ChannelGroup[] = [];
  const orgWide = channels.filter((c) => c.teamId === null).sort(byKind);
  if (orgWide.length > 0) groups.push({ key: "rsc", label: "RSC", channels: orgWide });

  const teams = new Map<string, Channel[]>();
  for (const c of channels) {
    if (c.teamId) teams.set(c.teamId, [...(teams.get(c.teamId) ?? []), c]);
  }
  [...teams.entries()]
    .sort(([, a], [, b]) => (a[0].teamName ?? "").localeCompare(b[0].teamName ?? ""))
    .forEach(([teamId, list]) =>
      groups.push({ key: teamId, label: list[0].teamName ?? "Team", channels: list.sort(byKind) }),
    );
  return groups;
});

/** One channel the viewer can use, or the 404 page. */
export async function getChannel(id: string): Promise<Channel> {
  if (!z.guid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const { data } = await supabase
    .from("channels")
    .select(CHANNEL_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  return toChannel(data);
}

/**
 * A page of messages in chronological order. With `before`, the page ends just
 * before that timestamp (scrollback); with `after`, it starts just after it
 * (catching up after a dropped connection). Otherwise it's the latest page.
 */
export async function getMessages(
  channelId: string,
  { before, after }: { before?: string; after?: string } = {},
): Promise<{ messages: ChatMessage[]; hasMore: boolean }> {
  const supabase = await createClient();
  let query = supabase
    .from("channel_messages")
    .select("id, body, created_at, author_id, author:profiles(username)")
    .eq("channel_id", channelId)
    .order("created_at", { ascending: Boolean(after) })
    .limit(MESSAGE_PAGE_SIZE);
  if (before) query = query.lt("created_at", before);
  if (after) query = query.gt("created_at", after);

  const { data } = await query;
  const rows = data ?? [];
  const messages = rows.map((m) => ({
    id: m.id,
    body: m.body,
    createdAt: m.created_at,
    authorId: m.author_id,
    author: m.author?.username ?? "Former member",
  }));
  return {
    messages: after ? messages : messages.reverse(),
    hasMore: rows.length === MESSAGE_PAGE_SIZE,
  };
}
