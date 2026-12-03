import { HashIcon, SpeakerIcon } from "@/components/channels/icons";
import { TextChannel } from "@/components/channels/TextChannel";
import { VoiceRoom } from "@/components/channels/VoiceRoom";
import { Card } from "@/components/ui/Card";
import { canManageTeam, isAdminOrOwner, requireMember } from "@/lib/auth/viewer";
import { type Channel, getChannel, getMessages } from "@/lib/data/channels";
import { voiceConfig } from "@/lib/voice/livekit";

export const metadata = { title: "Channels" };

export default async function ChannelPage({ params }: PageProps<"/members/channels/[id]">) {
  const viewer = await requireMember();
  const channel = await getChannel((await params).id);
  const label = channel.teamName ?? "RSC";

  if (channel.kind === "voice") {
    return (
      <Card as="section">
        <ChannelHeader channel={channel} label={label} />
        <VoiceRoom
          channel={{ id: channel.id, name: channel.name, label }}
          enabled={voiceConfig() !== null}
        />
      </Card>
    );
  }

  const { messages, hasMore } = await getMessages(channel.id);
  const canModerate = channel.teamId
    ? canManageTeam(viewer, channel.teamId)
    : isAdminOrOwner(viewer);

  return (
    <Card as="section" className="flex h-[calc(100dvh-12rem)] min-h-[26rem] flex-col">
      <ChannelHeader channel={channel} label={label} />
      <TextChannel
        key={channel.id}
        channel={{ id: channel.id, name: channel.name }}
        viewer={{ id: viewer.id, username: viewer.username }}
        canModerate={canModerate}
        initialMessages={messages}
        initialHasMore={hasMore}
      />
    </Card>
  );
}

function ChannelHeader({ channel, label }: { channel: Channel; label: string }) {
  const Icon = channel.kind === "voice" ? SpeakerIcon : HashIcon;
  return (
    <header className="flex min-h-18 items-center gap-3 border-b border-rsc-line px-5 py-3">
      <Icon className="size-6 text-rsc-muted" />
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold tracking-widest text-rsc-muted uppercase">
          {label}
          {channel.kind === "voice" && " · Voice"}
        </p>
        <h1 className="truncate text-2xl leading-tight">{channel.name}</h1>
      </div>
      {channel.topic && (
        <p className="ml-2 hidden truncate border-l border-rsc-line pl-4 text-sm text-rsc-muted md:block">
          {channel.topic}
        </p>
      )}
    </header>
  );
}
