import { redirect } from "next/navigation";
import { EmptyState } from "@/components/ui/EmptyState";
import { requireMember } from "@/lib/auth/viewer";
import { getChannelGroups } from "@/lib/data/channels";

export const metadata = { title: "Channels" };

/** Opens the first text channel (org-wide #general by default). */
export default async function ChannelsIndexPage() {
  await requireMember();
  const channels = (await getChannelGroups()).flatMap((g) => g.channels);
  const first = channels.find((c) => c.kind === "text") ?? channels[0];
  if (first) redirect(`/members/channels/${first.id}`);

  return (
    <EmptyState title="No channels yet">
      Owners can create channels from Leadership tools → Channels.
    </EmptyState>
  );
}
