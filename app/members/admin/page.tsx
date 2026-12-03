import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { requireAdminOrOwner } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Leadership tools" };

export default async function AdminHome() {
  const viewer = await requireAdminOrOwner();
  const supabase = await createClient();
  const [{ count: pendingApps }, { count: members }, { count: archived }] = await Promise.all([
    supabase
      .from("applications")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("memberships")
      .select("user_id", { count: "exact", head: true })
      .eq("status", "approved"),
    viewer.role === "owner"
      ? supabase
          .from("feed_posts")
          .select("id", { count: "exact", head: true })
          .not("archived_at", "is", null)
      : Promise.resolve({ count: null }),
  ]);

  const tiles = [
    {
      href: "/members/admin/applications",
      label: "Applications awaiting review",
      value: pendingApps ?? 0,
    },
    { href: "/members/admin/members", label: "Current members", value: members ?? 0 },
    ...(viewer.role === "owner"
      ? [{ href: "/members/admin/feed", label: "Archived feed posts", value: archived ?? 0 }]
      : []),
  ];

  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {tiles.map((t) => (
        <li key={t.href}>
          <Link href={t.href} className="block">
            <Card className="p-6 transition-colors hover:border-rsc-purple">
              <p className="font-display text-5xl font-bold tabular-nums">{t.value}</p>
              <p className="mt-2 text-sm text-rsc-silver">{t.label}</p>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
