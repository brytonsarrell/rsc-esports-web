import Link from "next/link";
import { TeamFields } from "@/components/members/TeamFields";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ActionForm } from "@/components/ui/FormStatus";
import { requireOwner } from "@/lib/auth/viewer";
import { getTeams } from "@/lib/data/teams";
import { createClient } from "@/lib/supabase/server";
import { createTeam } from "../actions";

export const metadata = { title: "Manage teams" };

export default async function AdminTeamsPage() {
  await requireOwner();
  const supabase = await createClient();
  const [teams, { data: divisions }] = await Promise.all([
    getTeams(),
    supabase.from("divisions").select("id, name").order("sort"),
  ]);

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_26rem]">
      <Card as="section">
        <CardHeader title="Teams" />
        <ul className="divide-y divide-rsc-line">
          {teams.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="font-semibold">
                  {t.name} {!t.active && <Badge className="ml-1">Inactive</Badge>}
                </p>
                <p className="text-sm text-rsc-muted">{t.divisions?.name}</p>
              </div>
              <Link
                href={`/members/admin/teams/${t.id}`}
                className="text-sm font-semibold text-rsc-purple-tint hover:text-white"
              >
                Edit →
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      <Card as="section" className="h-fit">
        <CardHeader title="Create a team" />
        <ActionForm action={createTeam} className="space-y-4 p-5">
          <TeamFields divisions={divisions ?? []} />
          <Button type="submit" className="w-full">
            Create team
          </Button>
        </ActionForm>
      </Card>
    </div>
  );
}
