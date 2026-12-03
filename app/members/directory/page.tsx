import Link from "next/link";
import { PageHeader } from "@/components/members/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { requireMember } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata = { title: "Member Directory" };

type TypeFilter = "all" | "competitive" | "general";

/**
 * Usernames only, alphabetical — no avatars, online status, join dates,
 * search, or preferred-role filter. Former members never appear (style guide §3).
 */
export default async function DirectoryPage({ searchParams }: PageProps<"/members/directory">) {
  await requireMember();
  const params = await searchParams;
  const supabase = await createClient();

  const { data: divisions } = await supabase
    .from("divisions")
    .select("id, slug, name, short_name")
    .eq("active", true)
    .order("sort");
  const divisionSlug = typeof params.division === "string" ? params.division : "all";
  const division = divisions?.find((d) => d.slug === divisionSlug);
  const type: TypeFilter =
    params.type === "competitive" || params.type === "general" ? params.type : "all";

  let query = supabase.from("member_directory").select("id, username").order("username");
  if (division) query = query.contains("division_ids", [division.id]);
  if (type !== "all") query = query.eq("is_competitive", type === "competitive");

  const [{ data: members }, { data: recent }] = await Promise.all([
    query,
    supabase
      .from("member_directory")
      .select("id, username")
      .order("approved_at", { ascending: false })
      .limit(10),
  ]);

  const groups = new Map<string, { id: string; username: string }[]>();
  for (const m of members ?? []) {
    const letter = /[a-z]/i.test(m.username[0]) ? m.username[0].toUpperCase() : "#";
    (groups.get(letter) ?? groups.set(letter, []).get(letter)!).push({
      id: m.id!,
      username: m.username,
    });
  }

  const href = (next: { division?: string; type?: TypeFilter }) => {
    const qs = new URLSearchParams();
    const d = next.division ?? (division ? division.slug : "all");
    const t = next.type ?? type;
    if (d !== "all") qs.set("division", d);
    if (t !== "all") qs.set("type", t);
    const s = qs.toString();
    return `/members/directory${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHeader
        eyebrow="Members"
        title="Member directory"
        description="Every current RSC member. Select a username to view their profile."
      />

      <div className="grid gap-10 lg:grid-cols-[1fr_16rem]">
        <div>
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-8">
            <FilterGroup label="Division">
              <FilterLink href={href({ division: "all" })} active={!division}>
                All
              </FilterLink>
              {divisions?.map((d) => (
                <FilterLink
                  key={d.slug}
                  href={href({ division: d.slug })}
                  active={division?.slug === d.slug}
                >
                  {d.name}
                </FilterLink>
              ))}
            </FilterGroup>
            <FilterGroup label="Members">
              <FilterLink href={href({ type: "all" })} active={type === "all"}>
                All
              </FilterLink>
              <FilterLink href={href({ type: "competitive" })} active={type === "competitive"}>
                Competitive players
              </FilterLink>
              <FilterLink href={href({ type: "general" })} active={type === "general"}>
                General members
              </FilterLink>
            </FilterGroup>
          </div>

          <p className="mb-6 text-sm text-rsc-muted" aria-live="polite">
            {members?.length ?? 0} {members?.length === 1 ? "member" : "members"}
          </p>

          {groups.size === 0 ? (
            <EmptyState title="No members match these filters" />
          ) : (
            <div className="space-y-8">
              {[...groups.entries()].map(([letter, list]) => (
                <section key={letter} aria-labelledby={`letter-${letter}`}>
                  <h2
                    id={`letter-${letter}`}
                    className="mb-3 border-b border-rsc-line pb-2 text-xl text-rsc-purple-tint"
                  >
                    {letter}
                  </h2>
                  <ul className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3 md:grid-cols-4">
                    {list.map((m) => (
                      <li key={m.id}>
                        <Link
                          href={`/members/players/${encodeURIComponent(m.username)}`}
                          className="text-white hover:text-rsc-purple-tint"
                        >
                          {m.username}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>

        <aside
          aria-labelledby="recent-heading"
          className="h-fit border border-rsc-line bg-rsc-surface p-5"
        >
          <h2 id="recent-heading" className="mb-4 text-xl">
            Recently joined
          </h2>
          <ul className="space-y-2">
            {(recent ?? []).map((m) => (
              <li key={m.id}>
                <Link
                  href={`/members/players/${encodeURIComponent(m.username)}`}
                  className="text-rsc-silver hover:text-white"
                >
                  {m.username}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold tracking-wider text-rsc-muted uppercase">
        {label}
      </span>
      {children}
    </div>
  );
}

function FilterLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "border px-3 py-1.5 text-sm font-semibold transition-colors",
        active
          ? "border-rsc-purple bg-rsc-purple text-white"
          : "border-rsc-line text-rsc-silver hover:border-rsc-silver hover:text-white",
      )}
    >
      {children}
    </Link>
  );
}
