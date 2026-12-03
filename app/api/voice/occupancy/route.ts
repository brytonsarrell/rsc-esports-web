import { getViewer } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { voiceConfig, voiceOccupancy } from "@/lib/voice/livekit";

const noStore = { "Cache-Control": "no-store" };

/**
 * Who is in each voice channel the caller can see, for the channel sidebar.
 * RLS limits the channel list, so team voice stays private to the roster.
 */
export async function GET() {
  const viewer = await getViewer();
  if (!viewer || viewer.status !== "approved") {
    return Response.json({ error: "Members only." }, { status: 401, headers: noStore });
  }

  const config = voiceConfig();
  if (!config) return Response.json({ enabled: false, rooms: {} }, { headers: noStore });

  const supabase = await createClient();
  const { data: channels } = await supabase.from("channels").select("id").eq("kind", "voice");

  try {
    const rooms = await voiceOccupancy(
      config,
      (channels ?? []).map((c) => c.id),
    );
    return Response.json({ enabled: true, rooms }, { headers: noStore });
  } catch {
    return Response.json(
      { enabled: true, rooms: {}, error: "Voice server unavailable." },
      { status: 503, headers: noStore },
    );
  }
}
