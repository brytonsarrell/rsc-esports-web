import { notFound } from "next/navigation";
import { TeamFields } from "@/components/members/TeamFields";
import { TeamLogo } from "@/components/members/TeamLogo";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Checkbox, Field, Input, Select } from "@/components/ui/Form";
import { ActionForm } from "@/components/ui/FormStatus";
import { requireOwner } from "@/lib/auth/viewer";
import { signedUrl } from "@/lib/data/storage";
import { getRoster } from "@/lib/data/teams";
import { createClient } from "@/lib/supabase/server";
import { assignCaptain, deleteTeam, updateTeam } from "../../actions";

export const metadata = { title: "Edit team" };

export default async function AdminTeamEditPage({
  params,
}: PageProps<"/members/admin/teams/[id]">) {
  await requireOwner();
  const teamId = (await params).id;
  const supabase = await createClient();
  const { data: team } = await supabase
    .from("teams")
    .select("id, slug, name, division_id, tagline, about, logo_path, active")
    .eq("id", teamId)
    .maybeSingle();
  if (!team) notFound();

  const [{ data: divisions }, { data: members }, roster, logo] = await Promise.all([
    supabase.from("divisions").select("id, name").order("sort"),
    supabase.from("member_directory").select("id, username").order("username"),
    getRoster(team.id),
    signedUrl(supabase, "team-logos", team.logo_path),
  ]);
  const captain = roster.find((r) => r.is_captain);

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_24rem]">
      <Card as="section">
        <CardHeader
          title={team.name}
          action={
            <ButtonLink href={`/members/teams/${team.slug}`} variant="ghost" size="sm">
              View team
            </ButtonLink>
          }
        />
        <ActionForm action={updateTeam} className="space-y-4 p-5">
          <input type="hidden" name="team_id" value={team.id} />
          <TeamFields team={team} divisions={divisions ?? []} />
          <div className="flex items-center gap-5 border-t border-rsc-line pt-5">
            <TeamLogo src={logo} name={team.name} />
            <Field
              label="Team logo"
              htmlFor="logo"
              hint="PNG, JPG, or WebP up to 2 MB."
              className="flex-1"
            >
              <Input
                id="logo"
                name="logo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="file:mr-4 file:border-0 file:bg-rsc-raised file:px-3 file:py-1.5 file:text-sm file:text-white"
              />
            </Field>
          </div>
          {team.logo_path && <Checkbox name="remove_logo" label="Remove current logo" />}
          <Button type="submit">Save team</Button>
        </ActionForm>
      </Card>

      <div className="space-y-6">
        <Card as="section">
          <CardHeader title="Captain" />
          <ActionForm action={assignCaptain} className="space-y-4 p-5">
            <input type="hidden" name="team_id" value={team.id} />
            <p className="text-sm text-rsc-muted">
              {captain ? (
                <>
                  Current captain:{" "}
                  <span className="font-semibold text-white">{captain.username}</span>
                </>
              ) : (
                "No captain assigned."
              )}{" "}
              A new captain is added to the starting roster if needed.
            </p>
            <label htmlFor="captain" className="sr-only">
              Captain
            </label>
            <Select id="captain" name="user_id" defaultValue={captain?.user_id ?? ""}>
              <option value="">No captain</option>
              {(members ?? []).map((m) => (
                <option key={m.id} value={m.id!}>
                  {m.username}
                </option>
              ))}
            </Select>
            <Button type="submit" className="w-full">
              Save captain
            </Button>
          </ActionForm>
        </Card>

        <Card as="section" className="border-rsc-danger/40">
          <CardHeader title="Delete team" />
          <ActionForm
            action={deleteTeam}
            confirmMessage={`Delete ${team.name}? Its roster, schedule, results, and attendance will be permanently removed.`}
            className="space-y-3 p-5"
          >
            <input type="hidden" name="team_id" value={team.id} />
            <p className="text-sm text-rsc-muted">
              Prefer marking a team inactive to keep its history.
            </p>
            <Button type="submit" variant="danger" className="w-full">
              Delete permanently
            </Button>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}
