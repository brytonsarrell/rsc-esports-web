import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Form";
import { ActionForm } from "@/components/ui/FormStatus";
import { requireTeamManager } from "@/lib/auth/viewer";
import { getRoster, getTeamBySlug } from "@/lib/data/teams";
import { createClient } from "@/lib/supabase/server";
import { rosterAdd, rosterRemove, rosterSetRole, rosterSetSlot } from "./actions";

export const metadata = { title: "Roster" };

export default async function ManageRosterPage({
  params,
}: PageProps<"/members/teams/[slug]/manage">) {
  const team = await getTeamBySlug((await params).slug);
  await requireTeamManager(team.id);
  const supabase = await createClient();
  const [roster, { data: members }] = await Promise.all([
    getRoster(team.id),
    supabase.from("member_directory").select("id, username").order("username"),
  ]);
  const onRoster = new Set(roster.map((r) => r.user_id));
  const available = (members ?? []).filter((m) => m.id && !onRoster.has(m.id));

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_22rem]">
      <Card as="section">
        <CardHeader title="Current roster" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="text-xs tracking-wider text-rsc-muted uppercase">
              <tr>
                <th scope="col" className="px-5 py-3">
                  Player
                </th>
                <th scope="col" className="px-5 py-3">
                  Position
                </th>
                <th scope="col" className="px-5 py-3">
                  In-game role
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {roster.map((m) => (
                <tr key={m.user_id} className="border-t border-rsc-line align-top">
                  <td className="px-5 py-3 font-semibold">
                    {m.username}{" "}
                    {m.is_captain && (
                      <Badge tone="purple" className="ml-1">
                        Captain
                      </Badge>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <ActionForm
                      action={rosterSetSlot}
                      compact
                      hideSuccess
                      className="flex items-center gap-3"
                    >
                      <input type="hidden" name="team_id" value={team.id} />
                      <input type="hidden" name="user_id" value={m.user_id} />
                      <input
                        type="hidden"
                        name="slot"
                        value={m.slot === "starter" ? "substitute" : "starter"}
                      />
                      <span className={m.slot === "starter" ? "text-white" : "text-rsc-silver"}>
                        {m.slot === "starter" ? "Starter" : "Substitute"}
                      </span>
                      <button
                        type="submit"
                        className="text-xs font-semibold text-rsc-purple-tint hover:text-white"
                      >
                        {m.slot === "starter" ? "Move to subs" : "Promote to starter"}
                      </button>
                    </ActionForm>
                  </td>
                  <td className="px-5 py-3">
                    <ActionForm action={rosterSetRole} compact className="flex items-center gap-2">
                      <input type="hidden" name="team_id" value={team.id} />
                      <input type="hidden" name="user_id" value={m.user_id} />
                      <label className="sr-only" htmlFor={`role-${m.user_id}`}>
                        In-game role for {m.username}
                      </label>
                      <Input
                        id={`role-${m.user_id}`}
                        name="in_game_role"
                        defaultValue={m.in_game_role ?? ""}
                        maxLength={32}
                        className="h-9 w-40 py-1 text-sm"
                        placeholder="e.g. Slayer"
                      />
                      <Button type="submit" variant="ghost" size="sm">
                        Save
                      </Button>
                    </ActionForm>
                  </td>
                  <td className="px-5 py-3 text-right">
                    {!m.is_captain && (
                      <ActionForm
                        action={rosterRemove}
                        compact
                        confirmMessage={`Remove ${m.username} from ${team.name}?`}
                      >
                        <input type="hidden" name="team_id" value={team.id} />
                        <input type="hidden" name="user_id" value={m.user_id} />
                        <button
                          type="submit"
                          className="text-xs font-semibold text-rsc-danger hover:underline"
                        >
                          Remove
                        </button>
                      </ActionForm>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card as="section" className="h-fit">
        <CardHeader title="Add a player" />
        <ActionForm action={rosterAdd} resetOnSuccess className="space-y-4 p-5">
          <input type="hidden" name="team_id" value={team.id} />
          <p className="text-sm text-rsc-muted">
            Add any current RSC member. They join immediately, with no acceptance step.
          </p>
          <div className="space-y-1.5">
            <label htmlFor="add-user" className="text-sm font-semibold text-rsc-silver">
              Member
            </label>
            <Select id="add-user" name="user_id" required defaultValue="">
              <option value="" disabled>
                Select a member…
              </option>
              {available.map((m) => (
                <option key={m.id} value={m.id!}>
                  {m.username}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="add-slot" className="text-sm font-semibold text-rsc-silver">
              Position
            </label>
            <Select id="add-slot" name="slot" defaultValue="substitute">
              <option value="starter">Starter</option>
              <option value="substitute">Substitute</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="add-role" className="text-sm font-semibold text-rsc-silver">
              In-game role (optional)
            </label>
            <Input
              id="add-role"
              name="in_game_role"
              maxLength={32}
              placeholder="e.g. Entry Fragger"
            />
          </div>
          <Button type="submit" className="w-full">
            Add to roster
          </Button>
        </ActionForm>
      </Card>
    </div>
  );
}
