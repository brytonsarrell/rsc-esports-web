import type { Metadata } from "next";
import { PageHero } from "@/components/layout/PageHero";
import { Container } from "@/components/ui/Container";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Rogue Shadow Company collects and uses member information.",
};

/** TODO(RSC): this is a starting template. Have it reviewed before launch. */
export default function PrivacyPage() {
  return (
    <>
      <PageHero eyebrow="Privacy" title="Privacy notice" />
      <Container className="py-16">
        <div className="max-w-3xl space-y-8 leading-relaxed text-rsc-silver [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:text-white">
          <section>
            <h2>What we collect</h2>
            <p>
              When you sign in with Discord we receive your Discord account ID, display name, avatar
              URL, and email address. If you apply or become a member we also store your application
              answers, the profile details you choose to add (username, bio, avatar, social links,
              preferred role), and competitive information such as team rosters, schedules, match
              results, and attendance responses. Messages you post in text channels are stored until
              you or a moderator deletes them.
            </p>
            <p className="mt-3">
              Voice channels are live audio only. They are not recorded or stored. Audio is relayed
              through our voice server (LiveKit) while you are connected, and other members in the
              channel can see that you are there.
            </p>
          </section>
          <section>
            <h2>How it is used</h2>
            <p>
              Your information is used to review applications, run the members-only area, organize
              teams and schedules, and calculate attendance for team captains. Public pages show
              aggregate totals only, such as the overall member count. They never show individual
              members.
            </p>
          </section>
          <section>
            <h2>Who can see it</h2>
            <p>
              Player profiles and the member directory are visible only to signed-in, approved RSC
              members. Attendance details are visible to you and your team captain. Org-wide channel
              messages are visible to all approved members; team channel messages are visible only
              to that team&apos;s roster and RSC Owners. RSC leadership can see applications, manage
              member records, and remove channel messages.
            </p>
          </section>
          <section>
            <h2>Your choices</h2>
            <p>
              You can edit your profile at any time. To request a copy or deletion of your data,
              contact{" "}
              <a
                className="text-rsc-purple-tint underline underline-offset-4 hover:text-white"
                href={`mailto:${site.privacyContact}`}
              >
                {site.privacyContact}
              </a>
              .
            </p>
          </section>
        </div>
      </Container>
    </>
  );
}
