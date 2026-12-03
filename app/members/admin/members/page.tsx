import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Form";
import { ActionForm } from "@/components/ui/FormStatus";
import { requireAdminOrOwner } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { setMemberDivisions, setMembership } from "../actions";

export const metadata = { title: "Manage members" };

const STATUS_TONE = {
  approved: "success",
  pending: "warning",
  rejected: "danger",
  removed: "neutral",
} as const;

export default async function AdminMembersPage({
  searchParams,
}: PageProps<"/members/admin/members">) {
  const viewer = await requireAdminOrOwner();
  const owner = viewer.role === "owner";
  const status = (await searchParams).status;
  const filter =
    status === "pending" || status === "removed" || status === "rejected" ? status : "approved";
  const supabase = await createClient();

  const [{ data: rows }, { data: divisions }, { data: affiliations }] = await Promise.all([
    supabase
      .from("memberships")
      .select("user_id, status, site_role, profiles!memberships_user_id_fkey(username)")
      .eq("status", filter)
      .order("created_at"),
    supabase.from("divisions").select("id, short_name").order("sort"),
    supabase.from("member_divisions").select("user_id, division_id"),
  ]);
  const members = (rows ?? []).sort((a, b) =>
    (a.profiles?.username ?? "").localeCompare(b.profiles?.username ?? ""),
  );
  const divs = new Map<string, Set<number>>();
  for (const a of affiliations ?? [])
    (divs.get(a.user_id) ?? divs.set(a.user_id, new Set()).get(a.user_id)!).add(a.division_id);

  return (
    <>
      <div role="group" aria-label="Filter by status" className="mb-6 flex flex-wrap gap-2">
        {(["approved", "pending", "rejected", "removed"] as const).map((s) => (
          <Link
            key={s}
            href={
              s === "approved" ? "/members/admin/members" : `/members/admin/members?status=${s}`
            }
            aria-current={filter === s ? "true" : undefined}
            className={
              filter === s
                ? "border border-rsc-purple bg-rsc-purple px-3 py-1.5 text-sm font-semibold capitalize"
                : "border border-rsc-line px-3 py-1.5 text-sm font-semibold text-rsc-silver capitalize hover:text-white"
            }
          >
            {s === "removed" ? "Former" : s}
          </Link>
        ))}
      </div>
      {!owner && (
        <p className="mb-6 text-sm text-rsc-muted">
          Administrators can edit profiles and division affiliation. Only Owners change roles or
          membership status.
        </p>
      )}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <thead className="text-xs tracking-wider text-rsc-muted uppercase">
              <tr>
                <th scope="col" className="px-5 py-3">
                  Member
                </th>
                <th scope="col" className="px-5 py-3">
                  Divisions
                </th>
                <th scope="col" className="px-5 py-3">
                  Status & role
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Profile
                </th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => {
                const username = m.profiles?.username ?? "Unknown";
                const mine = divs.get(m.user_id) ?? new Set<number>();
                return (
                  <tr key={m.user_id} className="border-t border-rsc-line align-top">
                    <td className="px-5 py-3">
                      <p className="font-semibold">{username}</p>
                      <Badge tone={STATUS_TONE[m.status]} className="mt-1">
                        {m.status}
                      </Badge>{" "}
                      {m.site_role !== "member" && (
                        <Badge tone="purple" className="mt-1">
                          {m.site_role}
                        </Badge>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <ActionForm
                        action={setMemberDivisions}
                        compact
                        className="flex flex-wrap items-center gap-3"
                      >
                        <input type="hidden" name="user_id" value={m.user_id} />
                        {(divisions ?? []).map((d) => (
                          <label key={d.id} className="flex items-center gap-1.5 text-rsc-silver">
                            <input
                              type="checkbox"
                              name="division_ids"
                              value={d.id}
                              defaultChecked={mine.has(d.id)}
                              className="accent-rsc-purple"
                            />
                            {d.short_name}
                          </label>
                        ))}
                        <button
                          type="submit"
                          className="text-xs font-semibold text-rsc-purple-tint hover:text-white"
                        >
                          Save
                        </button>
                      </ActionForm>
                    </td>
                    <td className="px-5 py-3">
                      {owner && m.user_id !== viewer.id ? (
                        <ActionForm
                          action={setMembership}
                          compact
                          className="flex flex-wrap items-center gap-2"
                        >
                          <input type="hidden" name="user_id" value={m.user_id} />
                          <label className="sr-only" htmlFor={`status-${m.user_id}`}>
                            Status for {username}
                          </label>
                          <Select
                            id={`status-${m.user_id}`}
                            name="status"
                            defaultValue={m.status}
                            className="h-9 w-32 py-1 text-sm"
                          >
                            <option value="approved">Approved</option>
                            <option value="pending">Pending</option>
                            <option value="rejected">Rejected</option>
                            <option value="removed">Removed</option>
                          </Select>
                          <label className="sr-only" htmlFor={`role-${m.user_id}`}>
                            Role for {username}
                          </label>
                          <Select
                            id={`role-${m.user_id}`}
                            name="role"
                            defaultValue={m.site_role}
                            className="h-9 w-32 py-1 text-sm"
                          >
                            <option value="member">Member</option>
                            <option value="admin">Administrator</option>
                            <option value="owner">Owner</option>
                          </Select>
                          <Button type="submit" variant="ghost" size="sm">
                            Apply
                          </Button>
                        </ActionForm>
                      ) : (
                        <span className="text-rsc-muted">
                          {m.user_id === viewer.id ? "You" : "—"}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {m.status === "approved" && (
                        <Link
                          href={`/members/players/${encodeURIComponent(username)}/edit`}
                          className="text-xs font-semibold text-rsc-purple-tint hover:text-white"
                        >
                          Edit profile
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {members.length === 0 && (
          <p className="px-5 py-6 text-sm text-rsc-muted">No accounts with this status.</p>
        )}
      </Card>
    </>
  );
}
