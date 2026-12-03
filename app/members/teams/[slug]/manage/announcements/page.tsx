import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Textarea } from "@/components/ui/Form";
import { ActionForm } from "@/components/ui/FormStatus";
import { LocalDateTime } from "@/components/ui/LocalDateTime";
import { requireTeamManager } from "@/lib/auth/viewer";
import { getTeamBySlug } from "@/lib/data/teams";
import { createClient } from "@/lib/supabase/server";
import { deleteAnnouncement, postAnnouncement } from "../actions";

export const metadata = { title: "Team announcements" };

export default async function ManageAnnouncementsPage({
  params,
}: PageProps<"/members/teams/[slug]/manage/announcements">) {
  const team = await getTeamBySlug((await params).slug);
  await requireTeamManager(team.id);
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("team_announcements")
    .select("id, body, created_at")
    .eq("team_id", team.id)
    .order("created_at", { ascending: false });

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_24rem]">
      <Card as="section">
        <CardHeader title="Posted" />
        {items && items.length > 0 ? (
          <ul className="divide-y divide-rsc-line">
            {items.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-4 px-5 py-4">
                <div>
                  <p className="leading-relaxed whitespace-pre-line text-rsc-silver">{a.body}</p>
                  <LocalDateTime iso={a.created_at} className="mt-1 block text-xs text-rsc-muted" />
                </div>
                <ActionForm
                  action={deleteAnnouncement}
                  compact
                  confirmMessage="Delete this announcement?"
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
            <EmptyState title="No announcements yet" />
          </div>
        )}
      </Card>
      <Card as="section" className="h-fit">
        <CardHeader title="New announcement" />
        <ActionForm action={postAnnouncement} resetOnSuccess className="space-y-4 p-5">
          <input type="hidden" name="team_id" value={team.id} />
          <p className="text-sm text-rsc-muted">Visible only to this team’s roster.</p>
          <label htmlFor="body" className="sr-only">
            Announcement
          </label>
          <Textarea id="body" name="body" required maxLength={2000} rows={5} />
          <Button type="submit" className="w-full">
            Post to team
          </Button>
        </ActionForm>
      </Card>
    </div>
  );
}
