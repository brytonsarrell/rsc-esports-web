import { HashIcon, SpeakerIcon } from "@/components/channels/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, Input, Select } from "@/components/ui/Form";
import { ActionForm } from "@/components/ui/FormStatus";
import { requireOwner } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { createChannel, deleteChannel, updateChannel } from "../actions";

export const metadata = { title: "Channels" };

export default async function AdminChannelsPage() {
  await requireOwner();
  const supabase = await createClient();
  const { data: channels } = await supabase
    .from("channels")
    .select("id, kind, name, topic")
    .is("team_id", null)
    .order("kind")
    .order("sort")
    .order("name");

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_24rem]">
      <Card as="section">
        <CardHeader title="Org-wide channels" />
        {channels && channels.length > 0 ? (
          <ul className="divide-y divide-rsc-line">
            {channels.map((c) => {
              const Icon = c.kind === "voice" ? SpeakerIcon : HashIcon;
              return (
                <li key={c.id} className="space-y-3 px-5 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2 font-semibold">
                      <Icon className="text-rsc-muted" />
                      <span className="truncate">{c.name}</span>
                      <Badge>{c.kind === "voice" ? "Voice" : "Text"}</Badge>
                    </span>
                    <ActionForm
                      action={deleteChannel}
                      compact
                      confirmMessage={
                        c.kind === "voice"
                          ? `Delete ${c.name}? Anyone connected will be disconnected.`
                          : `Delete #${c.name} and all of its messages?`
                      }
                    >
                      <input type="hidden" name="channel_id" value={c.id} />
                      <button
                        type="submit"
                        className="text-xs font-semibold text-rsc-danger hover:underline"
                      >
                        Delete<span className="sr-only"> {c.name}</span>
                      </button>
                    </ActionForm>
                  </div>
                  <ActionForm action={updateChannel} compact>
                    <div className="grid items-center gap-2 sm:grid-cols-[12rem_minmax(0,1fr)_auto]">
                      <input type="hidden" name="channel_id" value={c.id} />
                      <label htmlFor={`name-${c.id}`} className="sr-only">
                        Name of {c.name}
                      </label>
                      <Input
                        id={`name-${c.id}`}
                        name="name"
                        defaultValue={c.name}
                        required
                        maxLength={32}
                      />
                      <label htmlFor={`topic-${c.id}`} className="sr-only">
                        Topic of {c.name}
                      </label>
                      <Input
                        id={`topic-${c.id}`}
                        name="topic"
                        defaultValue={c.topic ?? ""}
                        maxLength={120}
                        placeholder="Topic (optional)"
                      />
                      <Button type="submit" variant="secondary" size="sm" className="h-11">
                        Save<span className="sr-only"> {c.name}</span>
                      </Button>
                    </div>
                  </ActionForm>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="p-5">
            <EmptyState title="No org-wide channels" />
          </div>
        )}
      </Card>

      <Card as="section" className="h-fit">
        <CardHeader title="New channel" />
        <ActionForm action={createChannel} resetOnSuccess className="p-5">
          <div className="space-y-5">
            <Field label="Type" htmlFor="kind">
              <Select id="kind" name="kind" defaultValue="text">
                <option value="text">Text</option>
                <option value="voice">Voice</option>
              </Select>
            </Field>
            <Field
              label="Name"
              htmlFor="name"
              hint="Text channel names become lowercase with dashes, like #scrim-talk."
            >
              <Input id="name" name="name" required maxLength={32} />
            </Field>
            <Field label="Topic" htmlFor="topic" hint="Optional. Shown at the top of the channel.">
              <Input id="topic" name="topic" maxLength={120} />
            </Field>
            <Button type="submit" className="w-full">
              Create channel
            </Button>
          </div>
        </ActionForm>
        <p className="border-t border-rsc-line px-5 py-4 text-sm text-rsc-muted">
          Every approved member can use org-wide channels. Each team also has its own #team-chat and
          Team comms voice channel, visible only to its roster and Owners. Those are created and
          removed with the team.
        </p>
      </Card>
    </div>
  );
}
