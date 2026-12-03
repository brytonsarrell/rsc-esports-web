import "server-only";
import { AccessToken, RoomServiceClient, TrackSource } from "livekit-server-sdk";

/**
 * Voice channels run on LiveKit (an SFU). The database decides who may join a
 * channel; this module turns that decision into a short-lived LiveKit token and
 * reads who is currently connected. The API secret never leaves the server.
 */
export type VoiceConfig = {
  /** WebSocket URL browsers connect to (wss://… in production). */
  url: string;
  /** URL this server uses for LiveKit's API. Differs from `url` in Docker. */
  apiUrl: string;
  key: string;
  secret: string;
};

export type VoiceOccupant = { id: string; name: string };

/** Null when voice isn't configured. Text channels still work without it. */
export function voiceConfig(): VoiceConfig | null {
  const url = process.env.LIVEKIT_URL;
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  if (!url || !key || !secret) return null;
  return { url, apiUrl: process.env.LIVEKIT_INTERNAL_URL || url, key, secret };
}

const ROOM_PREFIX = "rsc-voice-";

export const roomName = (channelId: string) => `${ROOM_PREFIX}${channelId}`;

/**
 * Join token for one voice channel. Microphone only: no camera, screen share,
 * or data messages. The identity is the member's user id, so joining from a
 * second tab replaces the first session.
 */
export async function mintVoiceToken(
  config: VoiceConfig,
  { channelId, userId, username }: { channelId: string; userId: string; username: string },
) {
  const token = new AccessToken(config.key, config.secret, {
    identity: userId,
    name: username,
    ttl: "10m", // only needs to outlive the join; LiveKit refreshes it while connected
  });
  token.addGrant({
    room: roomName(channelId),
    roomJoin: true,
    canSubscribe: true,
    canPublish: true,
    canPublishSources: [TrackSource.MICROPHONE],
    canPublishData: false,
    canUpdateOwnMetadata: false,
  });
  return token.toJwt();
}

/** Who is connected to each of the given voice channels (empty channels omitted). */
export async function voiceOccupancy(
  config: VoiceConfig,
  channelIds: string[],
): Promise<Record<string, VoiceOccupant[]>> {
  // listRooms([]) would list every room on the server, so never call it empty.
  if (channelIds.length === 0) return {};
  const allowed = new Set(channelIds.map(roomName));
  const service = new RoomServiceClient(config.apiUrl, config.key, config.secret);
  const rooms = await service.listRooms([...allowed]);
  const occupied = rooms.filter((r) => allowed.has(r.name) && r.numParticipants > 0);

  const entries = await Promise.all(
    occupied.map(async (room) => {
      const participants = await service.listParticipants(room.name);
      return [
        room.name.slice(ROOM_PREFIX.length),
        participants
          .map((p) => ({ id: p.identity, name: p.name || "Member" }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      ] as const;
    }),
  );
  return Object.fromEntries(entries.filter(([, people]) => people.length > 0));
}

/**
 * Best effort: drops a member from voice channels they just lost access to
 * (removed from a roster or from RSC). Never throws; LiveKit may be down.
 */
export async function removeFromVoice(userId: string, channelIds: string[]) {
  const config = voiceConfig();
  if (!config || channelIds.length === 0) return;
  const service = new RoomServiceClient(config.apiUrl, config.key, config.secret);
  await Promise.allSettled(channelIds.map((id) => service.removeParticipant(roomName(id), userId)));
}

/** Best effort: disconnects everyone from voice channels that were deleted. */
export async function closeVoiceRooms(channelIds: string[]) {
  const config = voiceConfig();
  if (!config || channelIds.length === 0) return;
  const service = new RoomServiceClient(config.apiUrl, config.key, config.secret);
  await Promise.allSettled(channelIds.map((id) => service.deleteRoom(roomName(id))));
}
