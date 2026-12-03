import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Form";
import { ActionForm } from "@/components/ui/FormStatus";
import { LocalDateTime } from "@/components/ui/LocalDateTime";
import { applicationQuestions } from "@/content/recruitment";
import { requireAdminOrOwner } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { approveApplication, rejectApplication } from "../actions";

export const metadata = { title: "Applications" };

export default async function ApplicationsPage() {
  await requireAdminOrOwner();
  const supabase = await createClient();
  const [{ data: pending }, { data: reviewed }, { data: divisions }] = await Promise.all([
    supabase
      .from("applications")
      .select(
        "id, division_ids, competitive_interest, answers, created_at, profiles!applications_user_id_fkey(username)",
      )
      .eq("status", "pending")
      .order("created_at"),
    supabase
      .from("applications")
      .select("id, status, reviewed_at, review_note, profiles!applications_user_id_fkey(username)")
      .neq("status", "pending")
      .order("reviewed_at", { ascending: false })
      .limit(15),
    supabase.from("divisions").select("id, name"),
  ]);
  const divisionName = new Map((divisions ?? []).map((d) => [d.id, d.name]));

  return (
    <div className="space-y-12">
      <section aria-labelledby="pending-heading">
        <h2 id="pending-heading" className="mb-4 text-2xl">
          Awaiting review ({pending?.length ?? 0})
        </h2>
        {pending && pending.length > 0 ? (
          <ul className="space-y-4">
            {pending.map((app) => {
              const answers = app.answers as Record<string, string>;
              return (
                <li key={app.id}>
                  <Card className="p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="font-display text-2xl font-bold tracking-wide uppercase">
                          {app.profiles?.username}
                        </p>
                        <p className="text-sm text-rsc-muted">
                          Applied <LocalDateTime iso={app.created_at} dateOnly />
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {app.division_ids.map((d) => (
                          <Badge key={d} tone="purple">
                            {divisionName.get(d) ?? "Division"}
                          </Badge>
                        ))}
                        {app.competitive_interest && <Badge tone="success">Wants to compete</Badge>}
                      </div>
                    </div>
                    <dl className="mt-5 space-y-4">
                      {applicationQuestions.map((q) => (
                        <div key={q.id}>
                          <dt className="text-xs font-semibold tracking-wider text-rsc-muted uppercase">
                            {q.label}
                          </dt>
                          <dd className="mt-1 whitespace-pre-line text-rsc-silver">
                            {answers[q.id] || "—"}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <div className="mt-6 flex flex-col gap-4 border-t border-rsc-line pt-5 md:flex-row md:items-start md:justify-between">
                      <ActionForm action={approveApplication}>
                        <input type="hidden" name="id" value={app.id} />
                        <Button type="submit">Approve</Button>
                      </ActionForm>
                      <ActionForm
                        action={rejectApplication}
                        confirmMessage={`Decline ${app.profiles?.username}'s application?`}
                        className="flex flex-1 flex-wrap items-center gap-2 md:max-w-md"
                      >
                        <input type="hidden" name="id" value={app.id} />
                        <label htmlFor={`note-${app.id}`} className="sr-only">
                          Internal note (optional)
                        </label>
                        <Input
                          id={`note-${app.id}`}
                          name="note"
                          maxLength={500}
                          placeholder="Internal note (optional)"
                          className="h-11 flex-1"
                        />
                        <Button type="submit" variant="danger">
                          Decline
                        </Button>
                      </ActionForm>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="No applications waiting" />
        )}
      </section>

      <section aria-labelledby="reviewed-heading">
        <h2 id="reviewed-heading" className="mb-4 text-2xl">
          Recently reviewed
        </h2>
        {reviewed && reviewed.length > 0 ? (
          <ul className="divide-y divide-rsc-line border border-rsc-line">
            {reviewed.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 bg-rsc-surface px-5 py-3 text-sm"
              >
                <span className="font-semibold">{a.profiles?.username}</span>
                <span className="text-rsc-muted">{a.review_note}</span>
                <span className="flex items-center gap-3">
                  <Badge tone={a.status === "approved" ? "success" : "danger"}>{a.status}</Badge>
                  {a.reviewed_at && (
                    <LocalDateTime iso={a.reviewed_at} dateOnly className="text-rsc-muted" />
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-rsc-muted">Nothing reviewed yet.</p>
        )}
      </section>
    </div>
  );
}
