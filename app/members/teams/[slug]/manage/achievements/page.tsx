import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Form";
import { ActionForm } from "@/components/ui/FormStatus";
import { LocalDateTime } from "@/components/ui/LocalDateTime";
import { requireTeamManager } from "@/lib/auth/viewer";
import { getTeamBySlug } from "@/lib/data/teams";
import { createClient } from "@/lib/supabase/server";
import { addAchievement, deleteAchievement } from "../actions";

export const metadata = { title: "Achievements" };

/** Members-only; never shown on public pages or player profiles (style guide §6). */
export default async function ManageAchievementsPage({
  params,
}: PageProps<"/members/teams/[slug]/manage/achievements">) {
  const team = await getTeamBySlug((await params).slug);
  await requireTeamManager(team.id);
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("team_achievements")
    .select("id, title, placement, achieved_on")
    .eq("team_id", team.id)
    .order("achieved_on", { ascending: false });

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_22rem]">
      <Card as="section">
        <CardHeader title="Recorded achievements" />
        {items && items.length > 0 ? (
          <ul className="divide-y divide-rsc-line">
            {items.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="font-semibold">{a.title}</p>
                  <p className="text-sm text-rsc-muted">
                    {a.placement && <span className="text-rsc-silver">{a.placement} · </span>}
                    <LocalDateTime iso={`${a.achieved_on}T12:00:00Z`} dateOnly />
                  </p>
                </div>
                <ActionForm
                  action={deleteAchievement}
                  compact
                  confirmMessage={`Delete "${a.title}"?`}
                >
                  <input type="hidden" name="team_id" value={team.id} />
                  <input type="hidden" name="id" value={a.id} />
                  <button
                    type="submit"
                    className="text-xs font-semibold text-rsc-danger hover:underline"
                  >
                    Delete
                  </button>
                </ActionForm>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-5">
            <EmptyState title="None yet" />
          </div>
        )}
      </Card>
      <Card as="section" className="h-fit">
        <CardHeader title="Add achievement" />
        <ActionForm action={addAchievement} resetOnSuccess className="space-y-4 p-5">
          <input type="hidden" name="team_id" value={team.id} />
          <div className="space-y-1.5">
            <label htmlFor="ach-title" className="text-sm font-semibold text-rsc-silver">
              Event or title
            </label>
            <Input
              id="ach-title"
              name="title"
              required
              maxLength={100}
              placeholder="e.g. Winter Open"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ach-placement" className="text-sm font-semibold text-rsc-silver">
              Placement (optional)
            </label>
            <Input
              id="ach-placement"
              name="placement"
              maxLength={24}
              placeholder="e.g. 1st, Top 8"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ach-date" className="text-sm font-semibold text-rsc-silver">
              Date
            </label>
            <Input id="ach-date" name="achieved_on" type="date" required />
          </div>
          <Button type="submit" className="w-full">
            Record achievement
          </Button>
        </ActionForm>
      </Card>
    </div>
  );
}
