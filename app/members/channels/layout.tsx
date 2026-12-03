import { Suspense } from "react";
import { ChannelNav } from "@/components/channels/ChannelNav";
import { VoiceOccupancyProvider } from "@/components/channels/VoiceOccupancy";
import { requireMember } from "@/lib/auth/viewer";
import { getChannelGroups } from "@/lib/data/channels";

/**
 * Discord-style shell: channel list on the left, the open channel on the right.
 * The list streams in behind its own boundary so the content area isn't held up.
 */
export default function ChannelsLayout({ children }: LayoutProps<"/members/channels">) {
  return (
    <VoiceOccupancyProvider>
      <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <Suspense fallback={<SidebarSkeleton />}>
          <ChannelSidebar />
        </Suspense>
        <div className="min-w-0">{children}</div>
      </div>
    </VoiceOccupancyProvider>
  );
}

async function ChannelSidebar() {
  await requireMember();
  const groups = await getChannelGroups();
  return (
    <ChannelNav
      groups={groups.map((g) => ({
        key: g.key,
        label: g.label,
        channels: g.channels.map((c) => ({ id: c.id, kind: c.kind, name: c.name })),
      }))}
    />
  );
}

function SidebarSkeleton() {
  return (
    <div aria-hidden className="h-12 animate-pulse border border-rsc-line bg-rsc-surface lg:h-80" />
  );
}
