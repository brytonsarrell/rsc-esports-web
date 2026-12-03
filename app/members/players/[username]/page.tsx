import { notFound } from "next/navigation";
import { Avatar } from "@/components/members/Avatar";
import { ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { isAdminOrOwner, requireMember } from "@/lib/auth/viewer";
import { getMemberProfile } from "@/lib/data/profiles";
import { signedUrl } from "@/lib/data/storage";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({ params }: PageProps<"/members/players/[username]">) {
  return { title: decodeURIComponent((await params).username) };
}

/**
 * Members-only profile. Shows username, avatar, bio, social links, and one
 * preferred role. Deliberately omits team/division, platform, experience, join
 * date, achievements, rank, and banners; no spotlight treatment (style guide §4).
 */
export default async function PlayerProfilePage({
  params,
}: PageProps<"/members/players/[username]">) {
  const viewer = await requireMember();
  const username = decodeURIComponent((await params).username);
  const profile = await getMemberProfile(username);
  if (!profile) notFound();

  const supabase = await createClient();
  const avatar = await signedUrl(supabase, "avatars", profile.avatar_path);
  const canEdit = profile.id === viewer.id || isAdminOrOwner(viewer);
  const socials = [
    { label: "Twitch", href: profile.twitch_url },
    { label: "Kick", href: profile.kick_url },
    { label: "Instagram", href: profile.instagram_url },
  ].filter((s): s is { label: string; href: string } => Boolean(s.href));

  return (
    <div className="mx-auto max-w-3xl">
      <Card className="p-6 sm:p-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <Avatar src={avatar} name={profile.username} size="xl" />
          <div className="flex-1">
            <h1 className="text-5xl leading-none break-all">{profile.username}</h1>
            {profile.gaming_roles?.name && (
              <p className="mt-3 flex items-center gap-2 text-sm text-rsc-silver">
                Preferred role <Badge tone="purple">{profile.gaming_roles.name}</Badge>
              </p>
            )}
          </div>
          {canEdit && (
            <ButtonLink
              href={`/members/players/${encodeURIComponent(profile.username)}/edit`}
              variant="secondary"
              size="sm"
            >
              Edit profile
            </ButtonLink>
          )}
        </div>

        <div className="mt-10 border-t border-rsc-line pt-8">
          <h2 className="mb-3 text-sm tracking-[0.2em] text-rsc-muted">Bio</h2>
          {profile.bio ? (
            <p className="text-lg leading-relaxed whitespace-pre-line text-rsc-silver">
              {profile.bio}
            </p>
          ) : (
            <p className="text-rsc-muted">No bio yet.</p>
          )}
        </div>

        {socials.length > 0 && (
          <div className="mt-8 border-t border-rsc-line pt-8">
            <h2 className="mb-3 text-sm tracking-[0.2em] text-rsc-muted">Find them on</h2>
            <ul className="flex flex-wrap gap-3">
              {socials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex items-center border border-rsc-line px-4 py-2 text-sm font-semibold hover:border-rsc-purple-tint hover:text-rsc-purple-tint"
                  >
                    {s.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </div>
  );
}
