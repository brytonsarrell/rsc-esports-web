"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { type ActionState, formString, fromDbError, fromZodError } from "@/lib/actions";
import { isAdminOrOwner, requireMember } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { profileSchema, validateImage } from "@/lib/validation/schemas";

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await requireMember();
  const targetId = formString(formData, "id");

  // Members edit their own profile; Owners and Administrators can edit any (style guide §4).
  if (targetId !== viewer.id && !isAdminOrOwner(viewer)) {
    return { ok: false, message: "You can only edit your own profile." };
  }

  const parsed = profileSchema.safeParse({
    username: formString(formData, "username"),
    bio: formString(formData, "bio"),
    twitch_url: formString(formData, "twitch_url"),
    kick_url: formString(formData, "kick_url"),
    instagram_url: formString(formData, "instagram_url"),
    preferred_role_id: formString(formData, "preferred_role_id"),
  });
  if (!parsed.success) return fromZodError(parsed.error);

  const avatar = formData.get("avatar");
  const file = avatar instanceof File && avatar.size > 0 ? avatar : null;
  const imageError = validateImage(file);
  if (imageError) return { ok: false, message: imageError, fieldErrors: { avatar: [imageError] } };

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("profiles")
    .select("avatar_path, username")
    .eq("id", targetId)
    .maybeSingle();
  if (!current) return { ok: false, message: "Profile not found." };

  let avatarPath = current.avatar_path;
  const removeAvatar = formData.get("remove_avatar") === "on";

  if (file) {
    const path = `${targetId}/${crypto.randomUUID()}.${EXT[file.type]}`;
    const { error } = await supabase.storage
      .from("avatars")
      .upload(path, file, { contentType: file.type, upsert: false });
    if (error) return { ok: false, message: "Couldn’t upload that image. Please try another." };
    avatarPath = path;
  } else if (removeAvatar) {
    avatarPath = null;
  }

  const { error } = await supabase
    .from("profiles")
    .update({ ...parsed.data, avatar_path: avatarPath })
    .eq("id", targetId);
  if (error) return fromDbError(error, "Couldn’t save the profile.");

  if (current.avatar_path && current.avatar_path !== avatarPath) {
    await supabase.storage.from("avatars").remove([current.avatar_path]);
  }

  if (parsed.data.username !== current.username) {
    redirect(`/members/players/${encodeURIComponent(parsed.data.username)}/edit?saved=1`);
  }
  refresh();
  return { ok: true, message: "Profile saved." };
}
