"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { HashIcon, MicIcon, SpeakerIcon } from "./icons";
import { useOccupants } from "./VoiceOccupancy";

export type NavChannel = { id: string; kind: "text" | "voice"; name: string };
export type NavGroup = { key: string; label: string; channels: NavChannel[] };

export function ChannelNav({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  const listId = useId();
  // Mobile: collapsed by default, and closes again after picking a channel.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  return (
    <nav
      aria-label="Channels"
      className="border border-rsc-line bg-rsc-surface lg:sticky lg:top-24"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpenOn(open ? null : pathname)}
        className="flex w-full items-center justify-between px-4 py-3 font-display text-base font-semibold tracking-wider uppercase lg:hidden"
      >
        Channels
        <svg
          viewBox="0 0 12 8"
          aria-hidden
          className={cn("w-3 transition-transform", open && "rotate-180")}
        >
          <path d="M1 1l5 5 5-5" stroke="currentColor" strokeWidth="1.6" fill="none" />
        </svg>
      </button>
      <div
        id={listId}
        className={cn("max-h-[70dvh] overflow-y-auto lg:block", open ? "block" : "hidden")}
      >
        {groups.map((group) => (
          <div key={group.key} className="border-t border-rsc-line py-3 first:border-t-0">
            <p
              id={`${listId}-${group.key}`}
              className="truncate px-4 pb-1 text-xs font-semibold tracking-widest text-rsc-muted uppercase"
            >
              {group.label}
            </p>
            <ul aria-labelledby={`${listId}-${group.key}`}>
              {group.channels.map((channel) => (
                <ChannelLink
                  key={channel.id}
                  channel={channel}
                  active={pathname === `/members/channels/${channel.id}`}
                />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}

function ChannelLink({ channel, active }: { channel: NavChannel; active: boolean }) {
  const voice = channel.kind === "voice";
  return (
    <li>
      <Link
        href={`/members/channels/${channel.id}`}
        aria-current={active ? "page" : undefined}
        className={cn(
          "mx-2 flex items-center gap-2 px-2 py-1.5 text-[0.95rem]",
          active
            ? "bg-rsc-purple/20 text-white"
            : "text-rsc-silver hover:bg-white/5 hover:text-white",
        )}
      >
        {voice ? (
          <SpeakerIcon className="text-rsc-muted" />
        ) : (
          <HashIcon className="text-rsc-muted" />
        )}
        <span className="truncate">{channel.name}</span>
      </Link>
      {voice && <Occupants channelId={channel.id} channelName={channel.name} />}
    </li>
  );
}

function Occupants({ channelId, channelName }: { channelId: string; channelName: string }) {
  const people = useOccupants(channelId);
  if (people.length === 0) return null;
  return (
    <ul aria-label={`In ${channelName}`} className="mr-2 mb-1 ml-10">
      {people.map((p) => (
        <li key={p.id} className="flex items-center gap-2 py-0.5 text-sm text-rsc-silver">
          <span
            aria-hidden
            className={cn(
              "size-2 shrink-0",
              p.speaking ? "bg-rsc-success" : "bg-rsc-raised ring-1 ring-rsc-line",
            )}
          />
          <span className="truncate">{p.name}</span>
          {p.micOn === false && (
            <span className="ml-auto text-rsc-muted">
              <MicIcon off className="size-3.5" />
              <span className="sr-only">(muted)</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
