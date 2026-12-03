import type { Metadata } from "next";
import { PageHero } from "@/components/layout/PageHero";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/Eyebrow";

export const metadata: Metadata = {
  title: "Recruitment",
  description:
    "Apply to join Rogue Shadow Company. Sign in with Discord, submit a short application, and RSC leadership will review it.",
};

const STEPS = [
  {
    title: "Sign in with Discord",
    body: "Your Discord account is your RSC login. No new passwords.",
  },
  {
    title: "Submit your application",
    body: "A few short questions about you as a player, your experience, and your availability.",
  },
  {
    title: "Leadership review",
    body: "RSC leadership reviews every application. You'll see your status when you sign in.",
  },
  {
    title: "Welcome to RSC",
    body: "Approved members unlock the members area: profiles, the directory, team pages, and schedules.",
  },
];

const LOOKING_FOR = [
  "Players who communicate clearly and stay composed",
  "People who show up when they say they will",
  "Competitors who want to improve and take feedback",
  "Community members who make lobbies better, not louder",
];

export default function RecruitmentPage() {
  return (
    <>
      <PageHero
        eyebrow="Recruitment"
        title="Join Rogue Shadow Company"
        lead="Whether you want to compete on a roster or just find a serious community to play with, every RSC member starts with the same application."
      >
        <ButtonLink href="/apply" size="lg">
          Start your application
        </ButtonLink>
      </PageHero>

      <section className="py-20">
        <Container className="grid gap-16 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="The process" title="How joining works" />
            <ol className="mt-10 space-y-6">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-5">
                  <span className="flex size-11 shrink-0 items-center justify-center bg-rsc-purple font-display text-lg font-bold clip-corner">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-2xl">{s.title}</h3>
                    <p className="mt-1 leading-relaxed text-rsc-silver">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <SectionHeading eyebrow="Who we're looking for" title="What RSC values" />
            <ul className="mt-10 space-y-4">
              {LOOKING_FOR.map((item) => (
                <li
                  key={item}
                  className="flex gap-3 border-b border-rsc-line pb-4 text-lg text-rsc-silver"
                >
                  <span aria-hidden className="mt-2.5 h-0.5 w-4 shrink-0 bg-rsc-purple" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-8 text-sm leading-relaxed text-rsc-muted">
              Interested in competing? Mention it in your application. Competitive roster spots are
              filled by team captains and leadership from approved members.
            </p>
          </div>
        </Container>
      </section>

      <section className="border-t border-rsc-line bg-rsc-ink py-16">
        <Container className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <h2 className="text-4xl leading-none">Ready when you are</h2>
          <ButtonLink href="/apply" size="lg">
            Apply with Discord
          </ButtonLink>
        </Container>
      </section>
    </>
  );
}
