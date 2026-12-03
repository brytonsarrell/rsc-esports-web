"use client";

import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";
import { MicIcon } from "./icons";
import { useOccupants } from "./VoiceOccupancy";
import { type VoiceChannelRef, VoiceControls, useVoice } from "./VoiceProvider";

export function VoiceRoom({ channel, enabled }: { channel: VoiceChannelRef; enabled: boolean }) {
  const voice = useVoice();
  const people = useOccupants(channel.id);
  const here = voice.channel?.id === channel.id && voice.status !== "idle";

  if (!enabled) {
    return (
      <div className="p-5">
        <EmptyState title="Voice isn’t set up yet">
          Voice channels need a LiveKit server. Text channels work without it.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-5">
      {people.length > 0 ? (
        <ul
          aria-label={`People in ${channel.name}`}
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
        >
          {people.map((p) => (
            <li
              key={p.id}
              className={cn(
                "flex items-center gap-3 border bg-rsc-ink px-4 py-3 transition-colors",
                p.speaking ? "border-rsc-success" : "border-rsc-line",
              )}
            >
              <span
                aria-hidden
                className="flex size-10 shrink-0 items-center justify-center bg-rsc-raised font-display text-lg font-bold text-rsc-purple-tint clip-corner"
              >
                {p.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1 truncate font-semibold">
                {p.name}
                {p.isLocal && <span className="font-normal text-rsc-muted"> (you)</span>}
              </span>
              {p.micOn === false && (
                <span className="text-rsc-danger">
                  <MicIcon off className="size-4" />
                  <span className="sr-only">Muted</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-rsc-muted">
          {voice.status === "connecting" && here ? "Connecting…" : "No one’s here yet."}
        </p>
      )}

      {here ? (
        <div className="flex flex-wrap items-center gap-4">
          <VoiceControls />
          <p className="text-sm text-rsc-muted">You stay connected while you browse other pages.</p>
        </div>
      ) : (
        <Button
          type="button"
          onClick={() => void voice.join(channel)}
          disabled={voice.status === "connecting"}
        >
          {voice.channel ? "Switch to this channel" : "Join voice"}
        </Button>
      )}
    </div>
  );
}
