import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { NavLinks, StaticNavLinks, type NavItem } from "@/components/layout/NavLinks";
import { Container } from "@/components/ui/Container";
import { signOut } from "@/lib/auth/actions";
import { getViewer, isAdminOrOwner } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { NotificationBell } from "./NotificationBell";

const BASE_NAV: NavItem[] = [
  { href: "/members", label: "Dashboard", exact: true },
  { href: "/members/directory", label: "Directory" },
  { href: "/members/teams", label: "Teams" },
  { href: "/members/competitive", label: "Competitive" },
  { href: "/members/channels", label: "Channels" },
];

export function MembersHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-rsc-line bg-rsc-black/90 backdrop-blur supports-[backdrop-filter]:bg-rsc-black/75">
      <Container className="relative flex h-18 items-center justify-between gap-6">
        <div className="flex items-center gap-10">
          <Logo href="/members" compact />
          <nav aria-label="Members" className="hidden lg:block">
            <Suspense
              fallback={<StaticNavLinks items={BASE_NAV} className="flex items-center gap-7" />}
            >
              <MembersNav />
            </Suspense>
          </nav>
        </div>
        <Suspense fallback={<div className="h-10 w-40" />}>
          <ViewerControls />
        </Suspense>
      </Container>
    </header>
  );
}

async function navItems(): Promise<NavItem[]> {
  const viewer = await getViewer();
  return viewer && viewer.status === "approved" && isAdminOrOwner(viewer)
    ? [...BASE_NAV, { href: "/members/admin", label: "Admin" }]
    : BASE_NAV;
}

async function MembersNav() {
  return <NavLinks items={await navItems()} className="flex items-center gap-7" />;
}

async function ViewerControls() {
  const viewer = await getViewer();
  if (!viewer || viewer.status !== "approved") return null;

  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", viewer.id)
    .is("read_at", null);

  const items = await navItems();
  const profileHref = `/members/players/${encodeURIComponent(viewer.username)}`;

  return (
    <div className="flex items-center gap-2">
      <NotificationBell userId={viewer.id} initialUnread={count ?? 0} />
      <Link
        href={profileHref}
        className="hidden h-10 items-center border border-rsc-line px-3 text-sm font-semibold hover:border-rsc-silver sm:inline-flex"
      >
        {viewer.username}
      </Link>
      <form action={signOut} className="hidden lg:block">
        <button type="submit" className="h-10 px-3 text-sm text-rsc-muted hover:text-white">
          Sign out
        </button>
      </form>
      <MobileMenu
        items={[...items, { href: profileHref, label: "My profile" }]}
        footer={
          <form action={signOut}>
            <button type="submit" className="text-sm text-rsc-muted hover:text-white">
              Sign out
            </button>
          </form>
        }
      />
    </div>
  );
}
