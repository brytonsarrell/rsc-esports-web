import Link from "next/link";
import { PageHeader } from "@/components/members/PageHeader";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ActionForm } from "@/components/ui/FormStatus";
import { LocalDateTime } from "@/components/ui/LocalDateTime";
import { requireMember } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { ATTENDANCE_LABEL, cn } from "@/lib/utils";
import { markAllRead } from "./actions";

export const metadata = { title: "Notifications" };

type AttendancePayload = {
  player?: string;
  status?: keyof typeof ATTENDANCE_LABEL;
  event_title?: string;
  event_starts_at?: string;
  team_slug?: string;
  team_name?: string;
};

export default async function NotificationsPage() {
  const viewer = await requireMember();
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("id, kind, data, read_at, created_at")
    .eq("recipient_id", viewer.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const hasUnread = (data ?? []).some((n) => !n.read_at);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notifications"
        description="Captains are notified here when a player changes their attendance status."
        actions={
          hasUnread && (
            <ActionForm action={markAllRead} compact hideSuccess>
              <Button type="submit" variant="secondary" size="sm">
                Mark all read
              </Button>
            </ActionForm>
          )
        }
      />
      {data && data.length > 0 ? (
        <ul className="divide-y divide-rsc-line border border-rsc-line">
          {data.map((n) => {
            const d = n.data as AttendancePayload;
            return (
              <li
                key={n.id}
                className={cn(
                  "flex gap-4 px-5 py-4",
                  n.read_at ? "bg-rsc-black" : "bg-rsc-surface",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "mt-2 size-2 shrink-0",
                    n.read_at ? "bg-transparent" : "bg-rsc-purple",
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p>
                    <span className="font-semibold">{d.player}</span> is now{" "}
                    <span className="font-semibold">
                      {d.status ? ATTENDANCE_LABEL[d.status] : "updated"}
                    </span>{" "}
                    for{" "}
                    <Link
                      href={`/members/teams/${d.team_slug}/manage/attendance`}
                      className="text-rsc-purple-tint hover:text-white"
                    >
                      {d.event_title}
                    </Link>
                    {d.team_name && <span className="text-rsc-silver"> ({d.team_name})</span>}
                  </p>
                  <p className="mt-1 text-xs text-rsc-muted">
                    {d.event_starts_at && (
                      <>
                        Event: <LocalDateTime iso={d.event_starts_at} /> ·{" "}
                      </>
                    )}
                    <LocalDateTime iso={n.created_at} />
                  </p>
                </div>
                {!n.read_at && <span className="sr-only">Unread</span>}
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title="You’re all caught up" />
      )}
    </div>
  );
}
