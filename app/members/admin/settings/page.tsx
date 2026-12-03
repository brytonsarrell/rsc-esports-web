import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Form";
import { ActionForm } from "@/components/ui/FormStatus";
import { requireOwner } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { addGamingRole, removeGamingRole, toggleDivision } from "../actions";

export const metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  await requireOwner();
  const supabase = await createClient();
  const [{ data: divisions }, { data: roles }] = await Promise.all([
    supabase.from("divisions").select("id, name, active").order("sort"),
    supabase.from("gaming_roles").select("id, name").order("sort").order("name"),
  ]);

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <Card as="section">
        <CardHeader title="Game divisions" />
        <ul className="divide-y divide-rsc-line">
          {(divisions ?? []).map((d) => (
            <li key={d.id} className="flex items-center justify-between px-5 py-4">
              <span className="flex items-center gap-2 font-semibold">
                {d.name}{" "}
                <Badge tone={d.active ? "success" : "neutral"}>
                  {d.active ? "Active" : "Inactive"}
                </Badge>
              </span>
              <ActionForm action={toggleDivision} compact>
                <input type="hidden" name="division_id" value={d.id} />
                <input type="hidden" name="active" value={String(!d.active)} />
                <button
                  type="submit"
                  className="text-xs font-semibold text-rsc-purple-tint hover:text-white"
                >
                  {d.active ? "Deactivate" : "Activate"}
                </button>
              </ActionForm>
            </li>
          ))}
        </ul>
        <p className="px-5 pb-5 text-xs text-rsc-muted">
          Active divisions count toward the public “game divisions” total.
        </p>
      </Card>

      <Card as="section">
        <CardHeader title="Preferred-role options" />
        <ul className="divide-y divide-rsc-line">
          {(roles ?? []).map((r) => (
            <li key={r.id} className="flex items-center justify-between px-5 py-3">
              <span>{r.name}</span>
              <ActionForm
                action={removeGamingRole}
                compact
                confirmMessage={`Remove "${r.name}"? Profiles using it will show no preference.`}
              >
                <input type="hidden" name="id" value={r.id} />
                <button
                  type="submit"
                  className="text-xs font-semibold text-rsc-danger hover:underline"
                >
                  Remove
                </button>
              </ActionForm>
            </li>
          ))}
        </ul>
        <ActionForm
          action={addGamingRole}
          resetOnSuccess
          className="flex gap-2 border-t border-rsc-line p-5"
        >
          <label htmlFor="new-role" className="sr-only">
            New role
          </label>
          <Input
            id="new-role"
            name="name"
            required
            maxLength={32}
            placeholder="e.g. Anchor"
            className="flex-1"
          />
          <Button type="submit" variant="secondary">
            Add
          </Button>
        </ActionForm>
      </Card>
    </div>
  );
}
