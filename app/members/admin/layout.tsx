import { Suspense } from "react";
import { PageHeader } from "@/components/members/PageHeader";
import { SubNav } from "@/components/members/SubNav";
import { requireAdminOrOwner } from "@/lib/auth/viewer";

/** Authorizes the viewer before rendering any tool, so navigation into it may block. */
export const instant = false;

export default async function AdminLayout({ children }: LayoutProps<"/members/admin">) {
  const viewer = await requireAdminOrOwner();
  const owner = viewer.role === "owner";
  const items = [
    { href: "/members/admin", label: "Overview" },
    { href: "/members/admin/applications", label: "Applications" },
    { href: "/members/admin/members", label: "Members" },
    ...(owner
      ? [
          { href: "/members/admin/teams", label: "Teams" },
          { href: "/members/admin/feed", label: "Activity feed" },
          { href: "/members/admin/channels", label: "Channels" },
          { href: "/members/admin/settings", label: "Settings" },
        ]
      : []),
  ];
  return (
    <>
      <PageHeader eyebrow={owner ? "Owner" : "Administrator"} title="Leadership tools" />
      <Suspense fallback={<div className="mb-8 h-12 border-b border-rsc-line" />}>
        <SubNav label="Leadership tools" items={items} />
      </Suspense>
      {children}
    </>
  );
}
