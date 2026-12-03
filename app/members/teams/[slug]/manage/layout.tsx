import { Suspense } from "react";
import { PageHeader } from "@/components/members/PageHeader";
import { SubNav } from "@/components/members/SubNav";
import { ButtonLink } from "@/components/ui/Button";
import { requireTeamManager } from "@/lib/auth/viewer";
import { getTeamBySlug } from "@/lib/data/teams";

/** Authorizes the viewer before rendering any tool, so navigation into it may block. */
export const instant = false;

export default async function ManageLayout({
  children,
  params,
}: LayoutProps<"/members/teams/[slug]/manage">) {
  const team = await getTeamBySlug((await params).slug);
  await requireTeamManager(team.id);
  const base = `/members/teams/${team.slug}/manage`;

  return (
    <>
      <PageHeader
        eyebrow="Captain tools"
        title={team.name}
        actions={
          <ButtonLink href={`/members/teams/${team.slug}`} variant="ghost" size="sm">
            ← Team page
          </ButtonLink>
        }
      />
      <Suspense fallback={<div className="mb-8 h-12 border-b border-rsc-line" />}>
        <SubNav
          label="Captain tools"
          items={[
            { href: base, label: "Roster" },
            { href: `${base}/schedule`, label: "Schedule" },
            { href: `${base}/results`, label: "Results" },
            { href: `${base}/attendance`, label: "Attendance" },
            { href: `${base}/announcements`, label: "Announcements" },
            { href: `${base}/achievements`, label: "Achievements" },
          ]}
        />
      </Suspense>
      {children}
    </>
  );
}
