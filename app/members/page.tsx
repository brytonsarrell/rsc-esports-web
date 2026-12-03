import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { requireMember } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Dashboard" };

/**
 * Same layout for every member: a standard (non-personalised) greeting and the
 * read-only activity feed. No quick-access panel, schedules, or stats here
 * (style guide §3). Feed shows no timestamps, comments, reactions, or pins.
 */
export default async function DashboardPage() {
  const viewer = await requireMember();
  const supabase = await createClient();
  const { data: posts } = await supabase
    .from("feed_posts")
    .select("id, title, body")
    .is("archived_at", null)
    .order("live_since", { ascending: false })
    .limit(50);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-12">
        <Eyebrow className="mb-3">Members area</Eyebrow>
        <h1 className="text-5xl leading-none sm:text-6xl">Welcome back to RSC</h1>
      </div>

      <section aria-labelledby="feed-heading">
        <div className="mb-6 flex items-center justify-between gap-4 border-b border-rsc-line pb-4">
          <h2 id="feed-heading" className="text-2xl">
            Activity
          </h2>
          {viewer.role === "owner" && (
            <ButtonLink href="/members/admin/feed" variant="secondary" size="sm">
              Manage posts
            </ButtonLink>
          )}
        </div>
        {posts && posts.length > 0 ? (
          <ul className="space-y-4">
            {posts.map((post) => (
              <li key={post.id}>
                <article className="border-l-2 border-rsc-purple bg-rsc-surface px-6 py-5">
                  <h3 className="text-2xl">{post.title}</h3>
                  <p className="mt-2 leading-relaxed whitespace-pre-line text-rsc-silver">
                    {post.body}
                  </p>
                </article>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No updates yet">Leadership updates will appear here.</EmptyState>
        )}
      </section>
    </div>
  );
}
