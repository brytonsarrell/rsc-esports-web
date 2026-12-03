"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { deleteMessage, loadMessages, sendMessage } from "@/app/members/channels/actions";
import { Button } from "@/components/ui/Button";
import type { ChatMessage } from "@/lib/data/channels";
import { getBrowserClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";
import { MESSAGE_MAX_LENGTH } from "@/lib/validation/schemas";

const GROUP_WINDOW_MS = 5 * 60_000;
const FORMER_MEMBER = "Former member";

type Props = {
  channel: { id: string; name: string };
  viewer: { id: string; username: string };
  /** Captain of this team (team channels) or Admin/Owner (org-wide channels). */
  canModerate: boolean;
  initialMessages: ChatMessage[];
  initialHasMore: boolean;
};

const byTime = (a: ChatMessage, b: ChatMessage) =>
  Date.parse(a.createdAt) - Date.parse(b.createdAt);

export function TextChannel({
  channel,
  viewer,
  canModerate,
  initialMessages,
  initialHasMore,
}: Props) {
  const [messages, setMessages] = useState(initialMessages);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stickToBottom = useRef(true);
  const restoreFromBottom = useRef<number | null>(null);
  const messagesRef = useRef(messages);
  const names = useRef<Map<string, string> | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  /** Author id → username, so live messages (which carry only the id) show a name. */
  const nameCache = useCallback(() => {
    names.current ??= new Map([
      ...initialMessages.map((m) => [m.authorId, m.author] as const),
      [viewer.id, viewer.username] as const,
    ]);
    return names.current;
  }, [initialMessages, viewer.id, viewer.username]);

  /** Adds messages (deduplicated by id) in time order. */
  const merge = useCallback(
    (incoming: ChatMessage[]) => {
      const cache = nameCache();
      incoming.forEach((m) => m.author !== FORMER_MEMBER && cache.set(m.authorId, m.author));
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const fresh = incoming.filter((m) => !seen.has(m.id));
        return fresh.length === 0 ? prev : [...prev, ...fresh].sort(byTime);
      });
    },
    [nameCache],
  );

  // ------------------------------------------------------------ live updates
  useEffect(() => {
    const supabase = getBrowserClient();
    let cancelled = false;
    let sub: ReturnType<typeof supabase.channel> | null = null;

    const authorName = async (authorId: string) => {
      const cache = nameCache();
      const cached = cache.get(authorId);
      if (cached) return cached;
      const { data } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", authorId)
        .maybeSingle();
      const name = data?.username ?? FORMER_MEMBER;
      cache.set(authorId, name);
      return name;
    };

    // After (re)subscribing, fetch anything posted while we weren't listening.
    const catchUp = async () => {
      const latest = messagesRef.current.at(-1)?.createdAt;
      const res = await loadMessages(channel.id, latest ? { after: latest } : {});
      if (!cancelled && res.ok) merge(res.data.messages);
    };

    // Realtime checks RLS when the channel joins, so join with the member's token.
    supabase.auth.getSession().then(async ({ data }) => {
      if (cancelled || !data.session) return;
      await supabase.realtime.setAuth(data.session.access_token);
      if (cancelled) return;
      sub = supabase
        .channel(`chat:${channel.id}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "channel_messages",
            filter: `channel_id=eq.${channel.id}`,
          },
          async (payload) => {
            const row = payload.new as {
              id: string;
              body: string;
              created_at: string;
              author_id: string;
            };
            const author = await authorName(row.author_id);
            if (cancelled) return;
            merge([
              {
                id: row.id,
                body: row.body,
                createdAt: new Date(row.created_at).toISOString(),
                authorId: row.author_id,
                author,
              },
            ]);
          },
        )
        // Delete events carry only the id and can't be filtered by channel.
        .on(
          "postgres_changes",
          { event: "DELETE", schema: "public", table: "channel_messages" },
          (payload) => {
            const id = (payload.old as { id?: string }).id;
            if (id) setMessages((prev) => prev.filter((m) => m.id !== id));
          },
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") void catchUp();
        });
    });

    return () => {
      cancelled = true;
      if (sub) void supabase.removeChannel(sub);
    };
  }, [channel.id, nameCache, merge]);

  // ------------------------------------------------------------ scrolling
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (restoreFromBottom.current !== null) {
      el.scrollTop = el.scrollHeight - restoreFromBottom.current;
      restoreFromBottom.current = null;
    } else if (stickToBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (el) stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const loadOlder = async () => {
    const first = messages[0];
    if (!first || loadingOlder) return;
    setLoadingOlder(true);
    const res = await loadMessages(channel.id, { before: first.createdAt });
    setLoadingOlder(false);
    if (!res.ok) return setError(res.error);
    const el = scrollRef.current;
    if (el) restoreFromBottom.current = el.scrollHeight - el.scrollTop;
    setHasMore(res.data.hasMore);
    merge(res.data.messages);
  };

  // ------------------------------------------------------------ sending + deleting
  const submit = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    setDraft("");
    const res = await sendMessage(channel.id, body);
    setSending(false);
    if (!res.ok) {
      setError(res.error);
      setDraft((current) => current || body); // give the text back unless they've moved on
      return;
    }
    stickToBottom.current = true;
    merge([res.data]);
    inputRef.current?.focus();
  };

  const remove = async (message: ChatMessage) => {
    if (!window.confirm("Delete this message?")) return;
    const res = await deleteMessage(message.id);
    if (!res.ok) return setError(res.error);
    setMessages((prev) => prev.filter((m) => m.id !== message.id));
  };

  return (
    <>
      <div
        ref={scrollRef}
        onScroll={onScroll}
        role="log"
        aria-label={`Messages in ${channel.name}`}
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto py-3 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-rsc-purple-tint"
      >
        {hasMore ? (
          <div className="flex justify-center pb-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={loadOlder}
              disabled={loadingOlder}
            >
              {loadingOlder ? "Loading…" : "Load earlier messages"}
            </Button>
          </div>
        ) : (
          <div className="px-5 pt-6 pb-4">
            <p className="font-display text-2xl tracking-wide uppercase">
              Welcome to #{channel.name}
            </p>
            <p className="text-sm text-rsc-muted">This is the start of the channel.</p>
          </div>
        )}
        <ol>
          {messages.map((m, i) => {
            const prev = messages[i - 1];
            const grouped =
              prev?.authorId === m.authorId &&
              Date.parse(m.createdAt) - Date.parse(prev.createdAt) < GROUP_WINDOW_MS;
            const canDelete = m.authorId === viewer.id || canModerate;
            return (
              <li
                key={m.id}
                className={cn(
                  "group relative px-5 pr-20 hover:bg-white/[0.03]",
                  grouped ? "py-0.5" : "pt-3 pb-0.5",
                )}
              >
                {grouped ? (
                  <span className="sr-only">
                    {m.author}, <MessageTime iso={m.createdAt} />:
                  </span>
                ) : (
                  <p className="flex items-baseline gap-2">
                    {m.author === FORMER_MEMBER ? (
                      <span className="font-semibold text-rsc-muted">{m.author}</span>
                    ) : (
                      <Link
                        href={`/members/players/${encodeURIComponent(m.author)}`}
                        className={cn(
                          "font-semibold hover:underline",
                          m.authorId === viewer.id ? "text-rsc-purple-tint" : "text-white",
                        )}
                      >
                        {m.author}
                      </Link>
                    )}
                    <MessageTime iso={m.createdAt} className="text-xs text-rsc-muted" />
                  </p>
                )}
                <p className="leading-relaxed break-words whitespace-pre-wrap text-rsc-silver">
                  {m.body}
                </p>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => remove(m)}
                    className="absolute top-1 right-4 text-xs font-semibold text-rsc-danger opacity-0 group-hover:opacity-100 hover:underline focus:opacity-100"
                  >
                    Delete<span className="sr-only"> message from {m.author}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <form onSubmit={submit} className="border-t border-rsc-line p-3">
        <label htmlFor="message" className="sr-only">
          Message #{channel.name}
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="message"
            ref={inputRef}
            rows={1}
            value={draft}
            maxLength={MESSAGE_MAX_LENGTH}
            placeholder={`Message #${channel.name}`}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void submit();
              }
            }}
            className="[field-sizing:content] max-h-40 min-h-11 flex-1 resize-none border border-rsc-line bg-rsc-ink px-3 py-2.5 text-base text-white placeholder:text-rsc-muted/70 focus:border-rsc-purple-tint focus:outline-none"
          />
          <Button type="submit" size="sm" className="h-11" disabled={!draft.trim() || sending}>
            Send
          </Button>
        </div>
        <div className="mt-1 flex justify-between gap-3 text-xs">
          {error ? (
            <p role="alert" className="text-rsc-danger">
              {error}
            </p>
          ) : (
            <p className="text-rsc-muted">Enter to send · Shift+Enter for a new line</p>
          )}
        </div>
      </form>
    </>
  );
}

const subscribe = () => () => {};

/** Time in the viewer's zone; today's messages show the time only. */
function MessageTime({ iso, className }: { iso: string; className?: string }) {
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const date = new Date(iso);
  const today = isClient && date.toDateString() === new Date().toDateString();
  const text = new Intl.DateTimeFormat(isClient ? undefined : "en-US", {
    ...(today ? {} : { month: "short", day: "numeric" }),
    hour: "numeric",
    minute: "2-digit",
    ...(isClient ? {} : { timeZone: "UTC", timeZoneName: "short" }),
  }).format(date);
  return (
    <time dateTime={iso} className={className}>
      {text}
    </time>
  );
}
