import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, Input, Textarea } from "@/components/ui/Form";
import { ActionForm } from "@/components/ui/FormStatus";
import { requireOwner } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { deletePost, restorePost, savePost } from "../actions";

export const metadata = { title: "Activity feed" };

/** Owners only. Posts archive automatically 90 days after going live; restore resets the clock. */
export default async function AdminFeedPage({ searchParams }: PageProps<"/members/admin/feed">) {
  await requireOwner();
  const params = await searchParams;
  const view = params.view === "archived" ? "archived" : "live";
  const editing = typeof params.edit === "string" ? params.edit : null;
  const supabase = await createClient();

  let q = supabase
    .from("feed_posts")
    .select("id, title, body, live_since")
    .order("live_since", { ascending: false });
  q = view === "archived" ? q.not("archived_at", "is", null) : q.is("archived_at", null);
  const { data: posts } = await q;
  const editPost = editing ? posts?.find((p) => p.id === editing) : undefined;
  const now = new Date().getTime();

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_26rem]">
      <section>
        <div role="group" aria-label="Post status" className="mb-4 flex gap-2">
          {(["live", "archived"] as const).map((v) => (
            <Link
              key={v}
              href={v === "live" ? "/members/admin/feed" : "/members/admin/feed?view=archived"}
              aria-current={view === v ? "true" : undefined}
              className={
                view === v
                  ? "border border-rsc-purple bg-rsc-purple px-3 py-1.5 text-sm font-semibold capitalize"
                  : "border border-rsc-line px-3 py-1.5 text-sm font-semibold text-rsc-silver capitalize hover:text-white"
              }
            >
              {v}
            </Link>
          ))}
        </div>
        {posts && posts.length > 0 ? (
          <ul className="space-y-3">
            {posts.map((p) => (
              <li key={p.id}>
                <Card className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="text-xl">{p.title}</h3>
                      <p className="mt-1 line-clamp-3 text-sm whitespace-pre-line text-rsc-silver">
                        {p.body}
                      </p>
                      {view === "live" && <AgeNote liveSince={p.live_since} now={now} />}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      {view === "live" ? (
                        <Link
                          href={`/members/admin/feed?edit=${p.id}`}
                          className="text-xs font-semibold text-rsc-purple-tint hover:text-white"
                        >
                          Edit
                        </Link>
                      ) : (
                        <ActionForm action={restorePost} compact>
                          <input type="hidden" name="id" value={p.id} />
                          <button
                            type="submit"
                            className="text-xs font-semibold text-rsc-success hover:underline"
                          >
                            Restore
                          </button>
                        </ActionForm>
                      )}
                      <ActionForm
                        action={deletePost}
                        compact
                        confirmMessage={`Delete "${p.title}" permanently?`}
                      >
                        <input type="hidden" name="id" value={p.id} />
                        <button
                          type="submit"
                          className="text-xs font-semibold text-rsc-danger hover:underline"
                        >
                          Delete
                        </button>
                      </ActionForm>
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={view === "live" ? "No live posts" : "No archived posts"} />
        )}
      </section>

      <Card as="section" className="h-fit">
        <CardHeader
          title={editPost ? "Edit post" : "New post"}
          action={
            editPost && (
              <Link href="/members/admin/feed" className="text-sm text-rsc-muted hover:text-white">
                Cancel
              </Link>
            )
          }
        />
        <ActionForm
          key={editPost?.id ?? "new"}
          action={savePost}
          resetOnSuccess={!editPost}
          className="space-y-4 p-5"
        >
          {editPost && <input type="hidden" name="id" value={editPost.id} />}
          <Field label="Title" htmlFor="post-title">
            <Input
              id="post-title"
              name="title"
              required
              maxLength={120}
              defaultValue={editPost?.title}
            />
          </Field>
          <Field label="Body" htmlFor="post-body">
            <Textarea
              id="post-body"
              name="body"
              required
              maxLength={5000}
              rows={7}
              defaultValue={editPost?.body}
            />
          </Field>
          <p className="text-xs text-rsc-muted">
            Members see the title and body only. There are no timestamps, comments, or reactions.
          </p>
          <Button type="submit" className="w-full">
            {editPost ? "Save changes" : "Publish"}
          </Button>
        </ActionForm>
      </Card>
    </div>
  );
}

function AgeNote({ liveSince, now }: { liveSince: string; now: number }) {
  const days = Math.floor((now - new Date(liveSince).getTime()) / 86_400_000);
  const left = 90 - days;
  return left <= 14 ? (
    <Badge tone="warning" className="mt-2">
      Archives in {Math.max(left, 0)} days
    </Badge>
  ) : null;
}
