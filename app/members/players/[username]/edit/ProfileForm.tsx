"use client";

import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Form";
import { FormMessage, SubmitButton, useFormAction } from "@/components/ui/FormStatus";
import { updateProfile } from "./actions";

type Profile = {
  id: string;
  username: string;
  bio: string | null;
  twitch_url: string | null;
  kick_url: string | null;
  instagram_url: string | null;
  preferred_role_id: number | null;
  avatar_path: string | null;
};

export function ProfileForm({
  profile,
  roles,
  savedNotice,
}: {
  profile: Profile;
  roles: { id: number; name: string }[];
  savedNotice: boolean;
}) {
  const { state, pending, onSubmit } = useFormAction(updateProfile, {
    initial: savedNotice ? { ok: true, message: "Profile saved." } : { ok: false },
  });
  const err = state.fieldErrors ?? {};

  return (
    <form onSubmit={onSubmit} className="space-y-7">
      <input type="hidden" name="id" value={profile.id} />

      <Field
        label="Username"
        htmlFor="username"
        hint="Your RSC or gaming username. Letters, numbers, . - _ only."
        errors={err.username}
      >
        <Input
          id="username"
          name="username"
          defaultValue={profile.username}
          required
          minLength={3}
          maxLength={24}
          invalid={!!err.username}
        />
      </Field>

      <Field label="Short bio" htmlFor="bio" hint="Up to 280 characters." errors={err.bio}>
        <Textarea
          id="bio"
          name="bio"
          defaultValue={profile.bio ?? ""}
          maxLength={280}
          rows={3}
          invalid={!!err.bio}
        />
      </Field>

      <Field
        label="Preferred role"
        htmlFor="preferred_role_id"
        hint="Pick one primary role."
        errors={err.preferred_role_id}
      >
        <Select
          id="preferred_role_id"
          name="preferred_role_id"
          defaultValue={profile.preferred_role_id ?? ""}
        >
          <option value="">No preference</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </Select>
      </Field>

      <Field
        label="Avatar"
        htmlFor="avatar"
        hint="JPG, PNG, or WebP, up to 2 MB."
        errors={err.avatar}
      >
        <Input
          id="avatar"
          name="avatar"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="file:mr-4 file:border-0 file:bg-rsc-raised file:px-3 file:py-1.5 file:text-sm file:text-white"
        />
      </Field>
      {profile.avatar_path && <Checkbox name="remove_avatar" label="Remove current avatar" />}

      <fieldset className="space-y-4 border-t border-rsc-line pt-6">
        <legend className="mb-2 font-display text-xl tracking-wide uppercase">Social links</legend>
        <Field
          label="Twitch"
          htmlFor="twitch_url"
          hint="Username or twitch.tv link"
          errors={err.twitch_url}
        >
          <Input
            id="twitch_url"
            name="twitch_url"
            defaultValue={profile.twitch_url ?? ""}
            placeholder="https://twitch.tv/yourname"
            invalid={!!err.twitch_url}
          />
        </Field>
        <Field
          label="Kick"
          htmlFor="kick_url"
          hint="Username or kick.com link"
          errors={err.kick_url}
        >
          <Input
            id="kick_url"
            name="kick_url"
            defaultValue={profile.kick_url ?? ""}
            placeholder="https://kick.com/yourname"
            invalid={!!err.kick_url}
          />
        </Field>
        <Field
          label="Instagram"
          htmlFor="instagram_url"
          hint="Username or instagram.com link"
          errors={err.instagram_url}
        >
          <Input
            id="instagram_url"
            name="instagram_url"
            defaultValue={profile.instagram_url ?? ""}
            placeholder="https://instagram.com/yourname"
            invalid={!!err.instagram_url}
          />
        </Field>
      </fieldset>

      <FormMessage state={state} />
      <SubmitButton pending={pending}>Save profile</SubmitButton>
    </form>
  );
}
