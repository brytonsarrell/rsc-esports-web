import type { Metadata } from "next";
import { PageHero } from "@/components/layout/PageHero";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/Eyebrow";

export const metadata: Metadata = {
  title: "Casual Gaming",
  description:
    "Not every night is a match night. RSC hosts movie nights, custom matches, and game nights for the whole community.",
};

const EVENT_EXAMPLES = [
  {
    title: "Movie nights",
    body: "Community watch parties where members hang out, unwind, and get to know each other away from the scoreboard.",
    icon: "M4 6h16v12H4z M8 6V4 M16 6V4 M4 10h16",
  },
  {
    title: "Custom matches",
    body: "Private lobbies with house rules, mixed teams, and modes you won't find in matchmaking. Open to every skill level.",
    icon: "M12 3 4 7v5c0 5 3.5 8 8 9 4.5-1 8-4 8-9V7l-8-4Z M9 12l2 2 4-4",
  },
  {
    title: "Game nights",
    body: "Something different from our main titles: party games, new releases, and whatever the community wants to play together.",
    icon: "M6 9h12a4 4 0 0 1 0 8h-1l-2-2H9l-2 2H6a4 4 0 0 1 0-8Z M8 12v2 M7 13h2 M15.5 12.5h.01 M17 14h.01",
  },
];

/**
 * Style guide §2: general intro + event examples only. No dates/times, photos,
 * video, member showcase, or Discord invite. CTA routes to recruitment.
 */
export default function CasualGamingPage() {
  return (
    <>
      <PageHero
        eyebrow="Casual gaming"
        title="More than match night"
        lead="RSC is a competitive organization, but it's also a community. Casual events give every member a reason to show up, whether or not they're on a roster."
      />

      <section className="py-20">
        <Container>
          <SectionHeading eyebrow="What we host" title="Community events" />
          <ul className="mt-12 grid gap-6 md:grid-cols-3">
            {EVENT_EXAMPLES.map((e) => (
              <li key={e.title} className="border border-rsc-line bg-rsc-surface p-7">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden
                  className="size-9 text-rsc-purple-tint"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={e.icon} />
                </svg>
                <h3 className="mt-5 text-2xl">{e.title}</h3>
                <p className="mt-3 leading-relaxed text-rsc-silver">{e.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="border-t border-rsc-line bg-rsc-ink py-20">
        <Container className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-4xl leading-none sm:text-5xl">Join the RSC Community</h2>
            <p className="mt-3 max-w-xl text-rsc-silver">
              Members get access to every community event. Start with a quick application.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/recruitment" size="lg">
              Join the RSC Community
            </ButtonLink>
            <ButtonLink href="/recruitment" variant="secondary" size="lg">
              Recruitment info
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
