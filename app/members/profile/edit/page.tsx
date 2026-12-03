import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth/viewer";

export default async function MyProfileEditRedirect() {
  const viewer = await requireMember();
  redirect(`/members/players/${encodeURIComponent(viewer.username)}/edit`);
}
