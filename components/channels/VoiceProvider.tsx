"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { Room } from "livekit-client";
import { joinVoice } from "@/app/members/channels/actions";
import { cn } from "@/lib/utils";
import { HeadphonesIcon, LeaveIcon, MicIcon } from "./icons";

export type VoiceChannelRef = { id: string; name: string; label: string };

export type VoiceParticipant = {
  id: string;
  name: string;
  speaking: boolean;
  micOn: boolean;
  isLocal: boolean;
};

type Status = "idle" | "connecting" | "connected" | "reconnecting";

type VoiceContextValue = {
  status: Status;
  channel: VoiceChannelRef | null;
  participants: VoiceParticipant[];
  /** The member's id once they've joined voice this session (for de-duplicating occupancy). */
  selfId: string | null;
  micOn: boolean;
  deafened: boolean;
  audioBlocked: boolean;
  notice: string | null;
  join: (channel: VoiceChannelRef) => Promise<void>;
  leave: () => void;
  toggleMic: () => void;
  toggleDeafen: () => void;
  enableAudio: () => void;
  dismissNotice: () => void;
};

const VoiceContext = createContext<VoiceContextValue | null>(null);

export function useVoice() {
  const value = useContext(VoiceContext);
  if (!value) throw new Error("useVoice must be used inside <VoiceProvider>");
  return value;
}

const MIC_BLOCKED =
  "Your microphone is blocked. Allow microphone access in your browser to talk. You can still listen.";

function snapshot(room: Room): VoiceParticipant[] {
  const local = room.localParticipant;
  return [local, ...room.remoteParticipants.values()]
    .map((p) => ({
      id: p.identity,
      name: p.name || "Member",
      speaking: p.isSpeaking,
      micOn: p.isMicrophoneEnabled,
      isLocal: p === local,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Holds the member's voice connection for the whole members area, so they stay
 * in voice while browsing other pages (like Discord). One channel at a time.
 * The LiveKit client is loaded only when someone joins.
 */
export function VoiceProvider({ children }: { children: React.ReactNode }) {
  const roomRef = useRef<Room | null>(null);
  const audioRootRef = useRef<HTMLDivElement>(null);
  const deafenedRef = useRef(false);
  const micBeforeDeafenRef = useRef(false);
  const attemptRef = useRef(0);

  const [status, setStatus] = useState<Status>("idle");
  const [channel, setChannel] = useState<VoiceChannelRef | null>(null);
  const [participants, setParticipants] = useState<VoiceParticipant[]>([]);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [micOn, setMicOn] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const applyDeafen = useCallback((value: boolean) => {
    deafenedRef.current = value;
    setDeafened(value);
    audioRootRef.current?.querySelectorAll("audio").forEach((el) => (el.muted = value));
  }, []);

  /** Forgets the current room (without disconnecting it) and clears the UI. */
  const reset = useCallback(() => {
    roomRef.current = null;
    audioRootRef.current?.replaceChildren();
    applyDeafen(false);
    setStatus("idle");
    setChannel(null);
    setParticipants([]);
    setMicOn(false);
    setAudioBlocked(false);
  }, [applyDeafen]);

  const leave = useCallback(() => {
    attemptRef.current += 1;
    const room = roomRef.current;
    reset();
    void room?.disconnect();
  }, [reset]);

  const join = useCallback(
    async (target: VoiceChannelRef) => {
      const previous = roomRef.current;
      reset();
      void previous?.disconnect();
      const attempt = ++attemptRef.current;
      setNotice(null);
      setChannel(target);
      setStatus("connecting");

      const [result, lk] = await Promise.all([joinVoice(target.id), import("livekit-client")]);
      if (attempt !== attemptRef.current) return; // left or switched meanwhile
      if (!result.ok) {
        reset();
        setNotice(result.error);
        return;
      }

      const { Room, RoomEvent, Track, ConnectionState, DisconnectReason } = lk;
      const room = new Room({
        adaptiveStream: false,
        dynacast: false,
        disconnectOnPageLeave: true,
        audioCaptureDefaults: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      roomRef.current = room;
      const current = () => roomRef.current === room;
      const sync = () => {
        if (!current()) return;
        setParticipants(snapshot(room));
        setMicOn(room.localParticipant.isMicrophoneEnabled);
      };

      room
        .on(RoomEvent.ParticipantConnected, sync)
        .on(RoomEvent.ParticipantDisconnected, sync)
        .on(RoomEvent.ActiveSpeakersChanged, sync)
        .on(RoomEvent.TrackMuted, sync)
        .on(RoomEvent.TrackUnmuted, sync)
        .on(RoomEvent.LocalTrackPublished, sync)
        .on(RoomEvent.LocalTrackUnpublished, sync)
        .on(RoomEvent.TrackSubscribed, (track) => {
          if (current() && track.kind === Track.Kind.Audio) {
            const el = track.attach();
            el.muted = deafenedRef.current;
            audioRootRef.current?.appendChild(el);
          }
          sync();
        })
        .on(RoomEvent.TrackUnsubscribed, (track) => {
          track.detach().forEach((el) => el.remove());
          sync();
        })
        .on(RoomEvent.AudioPlaybackStatusChanged, () => {
          if (current()) setAudioBlocked(!room.canPlaybackAudio);
        })
        .on(RoomEvent.ConnectionStateChanged, (state) => {
          if (!current()) return;
          if (state === ConnectionState.Connected) setStatus("connected");
          if (
            state === ConnectionState.Reconnecting ||
            state === ConnectionState.SignalReconnecting
          )
            setStatus("reconnecting");
        })
        .on(RoomEvent.Disconnected, (reason) => {
          if (!current()) return; // we left on purpose
          reset();
          setNotice(
            reason === DisconnectReason.DUPLICATE_IDENTITY
              ? "You joined voice from another tab or device."
              : reason === DisconnectReason.PARTICIPANT_REMOVED
                ? "You were removed from the voice channel."
                : reason === DisconnectReason.ROOM_DELETED
                  ? "This voice channel was closed."
                  : "Disconnected from voice.",
          );
        });

      try {
        await room.connect(result.data.url, result.data.token);
      } catch {
        if (current()) {
          reset();
          setNotice("Couldn’t connect to voice. Try again in a moment.");
        }
        return;
      }
      if (!current()) return;
      setStatus("connected");
      setSelfId(room.localParticipant.identity);
      setAudioBlocked(!room.canPlaybackAudio);
      try {
        await room.localParticipant.setMicrophoneEnabled(true);
      } catch {
        setNotice(MIC_BLOCKED);
      }
      sync();
    },
    [reset],
  );

  const toggleMic = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return;
    const enable = !room.localParticipant.isMicrophoneEnabled;
    if (enable && deafenedRef.current) applyDeafen(false); // talking implies listening
    try {
      await room.localParticipant.setMicrophoneEnabled(enable);
    } catch {
      setNotice(MIC_BLOCKED);
    }
    setMicOn(room.localParticipant.isMicrophoneEnabled);
    setParticipants(snapshot(room));
  }, [applyDeafen]);

  const toggleDeafen = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return;
    const deafen = !deafenedRef.current;
    applyDeafen(deafen);
    // Deafening also mutes the mic; undeafening restores it.
    if (deafen) {
      micBeforeDeafenRef.current = room.localParticipant.isMicrophoneEnabled;
      if (micBeforeDeafenRef.current) await room.localParticipant.setMicrophoneEnabled(false);
    } else if (micBeforeDeafenRef.current) {
      await room.localParticipant.setMicrophoneEnabled(true).catch(() => setNotice(MIC_BLOCKED));
    }
    setMicOn(room.localParticipant.isMicrophoneEnabled);
    setParticipants(snapshot(room));
  }, [applyDeafen]);

  const enableAudio = useCallback(() => {
    const room = roomRef.current;
    if (room) void room.startAudio().then(() => setAudioBlocked(!room.canPlaybackAudio));
  }, []);

  const dismissNotice = useCallback(() => setNotice(null), []);

  // Leaving the members area (or signing out) ends the call.
  useEffect(
    () => () => {
      void roomRef.current?.disconnect();
    },
    [],
  );

  const value: VoiceContextValue = {
    status,
    channel,
    participants,
    selfId,
    micOn,
    deafened,
    audioBlocked,
    notice,
    join,
    leave,
    toggleMic: () => void toggleMic(),
    toggleDeafen: () => void toggleDeafen(),
    enableAudio,
    dismissNotice,
  };

  return (
    <VoiceContext value={value}>
      {children}
      <div ref={audioRootRef} hidden />
      <VoiceDock />
    </VoiceContext>
  );
}

const controlButton =
  "inline-flex size-10 items-center justify-center border border-rsc-line text-rsc-silver transition-colors hover:border-rsc-silver hover:text-white aria-pressed:border-rsc-danger/60 aria-pressed:bg-rsc-danger/10 aria-pressed:text-rsc-danger";

/** Mute, deafen and disconnect. Used in the dock and on the voice channel page. */
export function VoiceControls({ className }: { className?: string }) {
  const voice = useVoice();
  const live = voice.status === "connected" || voice.status === "reconnecting";
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <button
        type="button"
        className={controlButton}
        aria-pressed={!voice.micOn}
        aria-label="Mute"
        title={voice.micOn ? "Mute" : "Unmute"}
        disabled={!live}
        onClick={voice.toggleMic}
      >
        <MicIcon off={!voice.micOn} className="size-5" />
      </button>
      <button
        type="button"
        className={controlButton}
        aria-pressed={voice.deafened}
        aria-label="Deafen"
        title={voice.deafened ? "Undeafen" : "Deafen"}
        disabled={!live}
        onClick={voice.toggleDeafen}
      >
        <HeadphonesIcon off={voice.deafened} className="size-5" />
      </button>
      <button
        type="button"
        className="inline-flex size-10 items-center justify-center bg-rsc-danger/90 text-rsc-black transition-colors hover:bg-rsc-danger"
        aria-label="Disconnect from voice"
        title="Disconnect"
        onClick={voice.leave}
      >
        <LeaveIcon className="size-5" />
      </button>
    </div>
  );
}

/** Floating status bar while connected, visible on every members page. */
function VoiceDock() {
  const voice = useVoice();
  if (voice.status === "idle" && !voice.notice) return null;

  const label =
    voice.status === "connected"
      ? "Voice connected"
      : voice.status === "reconnecting"
        ? "Reconnecting…"
        : "Connecting…";

  return (
    <section
      aria-label="Voice connection"
      className="fixed right-4 bottom-4 z-50 w-[min(22rem,calc(100vw-2rem))] border border-rsc-line bg-rsc-surface shadow-2xl shadow-black/60"
    >
      {voice.status !== "idle" && voice.channel && (
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p
              role="status"
              className={cn(
                "text-sm font-semibold",
                voice.status === "connected" ? "text-rsc-success" : "text-rsc-warning",
              )}
            >
              {label}
            </p>
            <Link
              href={`/members/channels/${voice.channel.id}`}
              className="block truncate text-xs text-rsc-muted hover:text-white"
            >
              {voice.channel.label} / {voice.channel.name}
            </Link>
          </div>
          <VoiceControls />
        </div>
      )}
      {voice.audioBlocked && (
        <button
          type="button"
          onClick={voice.enableAudio}
          className="block w-full border-t border-rsc-line px-4 py-2 text-left text-xs font-semibold text-rsc-purple-tint hover:text-white"
        >
          Your browser paused voice audio. Select to listen.
        </button>
      )}
      {voice.notice && (
        <div className="flex items-start justify-between gap-3 border-t border-rsc-line px-4 py-2">
          <p role="alert" className="text-xs text-rsc-warning">
            {voice.notice}
          </p>
          <button
            type="button"
            onClick={voice.dismissNotice}
            className="text-xs text-rsc-muted hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}
    </section>
  );
}
