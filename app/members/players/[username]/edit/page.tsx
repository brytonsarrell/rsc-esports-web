import { notFound } from "next/navigation";
import { PageHeader } from "@/components/members/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { isAdminOrOwner, requireMember } from "@/lib/auth/viewer";
import { getMemberProfile } from "@/lib/data/profiles";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "./ProfileForm";

export const metadata = { title: "Edit profile" };

export default async function EditProfilePage({
  params,
  searchParams,
}: PageProps<"/members/players/[username]/edit">) {
  const viewer = await requireMember();
  const username = decodeURIComponent((await params).username);
  const saved = (await searchParams).saved === "1";
  const profile = await getMemberProfile(username);
  if (!profile) notFound();
  if (profile.id !== viewer.id && !isAdminOrOwner(viewer)) notFound();

  const supabase = await createClient();
  const { data: roles } = await supabase.from("gaming_roles").select("id, name").order("sort");
  const isSelf = profile.id === viewer.id;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        eyebrow={isSelf ? "Your profile" : "Editing as leadership"}
        title={isSelf ? "Edit profile" : `Edit ${profile.username}`}
        actions={
          <ButtonLink
            href={`/members/players/${encodeURIComponent(profile.username)}`}
            variant="ghost"
            size="sm"
          >
            View profile
          </ButtonLink>
        }
      />
      <Card className="p-6 sm:p-8">
        <ProfileForm profile={profile} roles={roles ?? []} savedNotice={saved} />
      </Card>
    </div>
  );
}
