import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Form";

type Team = {
  name: string;
  slug: string;
  division_id: number;
  tagline: string | null;
  about: string | null;
  active: boolean;
};

export function TeamFields({
  team,
  divisions,
}: {
  team?: Team;
  divisions: { id: number; name: string }[];
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Team name" htmlFor="name">
          <Input
            id="name"
            name="name"
            required
            maxLength={48}
            defaultValue={team?.name}
            placeholder="RSC Phantom"
          />
        </Field>
        <Field label="URL slug" htmlFor="slug" hint="Lowercase letters, numbers, dashes.">
          <Input
            id="slug"
            name="slug"
            required
            maxLength={48}
            defaultValue={team?.slug}
            placeholder="phantom"
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
          />
        </Field>
      </div>
      <Field label="Division" htmlFor="division_id">
        <Select id="division_id" name="division_id" required defaultValue={team?.division_id ?? ""}>
          <option value="" disabled>
            Choose a division…
          </option>
          {divisions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Tagline (optional)" htmlFor="tagline">
        <Input id="tagline" name="tagline" maxLength={120} defaultValue={team?.tagline ?? ""} />
      </Field>
      <Field
        label="Competitive info (optional)"
        htmlFor="about"
        hint="Leagues, format, practice focus. Members-only."
      >
        <Textarea
          id="about"
          name="about"
          maxLength={1000}
          rows={4}
          defaultValue={team?.about ?? ""}
        />
      </Field>
      <Checkbox
        name="active"
        defaultChecked={team?.active ?? true}
        label="Active team (counts toward public totals)"
      />
    </>
  );
}
