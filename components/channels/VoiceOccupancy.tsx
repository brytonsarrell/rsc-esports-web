"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { VoiceOccupant } from "@/lib/voice/livekit";
import { useVoice } from "./VoiceProvider";

const POLL_MS = 15_000;

type Occupancy = {
  /** null until the first response arrives. */
  enabled: boolean | null;
  rooms: Record<string, VoiceOccupant[]>;
};

const OccupancyContext = createContext<Occupancy>({ enabled: null, rooms: {} });

/**
 * Polls who is in each voice channel (members-only route, RLS-scoped) while
 * the channels area is open and the tab is visible.
 */
export function VoiceOccupancyProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Occupancy>({ enabled: null, rooms: {} });
  const enabledRef = useRef<boolean | null>(null);
  const voice = useVoice();

  const refresh = useCallback(async () => {
    if (enabledRef.current === false || document.visibilityState !== "visible") return;
    try {
      const res = await fetch("/api/voice/occupancy", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as Occupancy;
      enabledRef.current = json.enabled;
      setState({ enabled: json.enabled, rooms: json.rooms ?? {} });
    } catch {
      // Offline or the voice server is down: keep the last known state.
    }
  }, []);

  useEffect(() => {
    const tick = () => void refresh();
    tick();
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [refresh]);

  // Re-read shortly after this member joins, switches, or leaves.
  const voiceKey = `${voice.status}:${voice.channel?.id ?? ""}`;
  useEffect(() => {
    const timer = setTimeout(() => void refresh(), 1500);
    return () => clearTimeout(timer);
  }, [voiceKey, refresh]);

  return <OccupancyContext value={state}>{children}</OccupancyContext>;
}

export type Occupant = VoiceOccupant & { speaking?: boolean; micOn?: boolean; isLocal?: boolean };

/**
 * Who is in a voice channel. For the channel this member is connected to, use
 * the live LiveKit view (speaking and mute state); otherwise the polled list.
 */
export function useOccupants(channelId: string): Occupant[] {
  const voice = useVoice();
  const { rooms } = useContext(OccupancyContext);
  if (voice.channel?.id === channelId && voice.participants.length > 0) return voice.participants;
  // Drop ourselves from channels we just left until the next poll catches up.
  return (rooms[channelId] ?? []).filter((p) => p.id !== voice.selfId);
}
