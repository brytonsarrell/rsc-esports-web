import type { Metadata } from "next";
import { PageHero } from "@/components/layout/PageHero";
import { RecruitBand } from "@/components/layout/RecruitBand";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/Eyebrow";

export const metadata: Metadata = {
  title: "Membership Structure",
  description:
    "How RSC is organized, from general members to leadership, and how members grow into competitive teams and leadership roles.",
};

/** Role names + hierarchy only. No responsibilities, no named Owners/Administrators (style guide §2). */
const TIERS = [
  { level: "Tier 4", name: "Leadership" },
  { level: "Tier 3", name: "Team Captains" },
  { level: "Tier 2", name: "Competitive Players" },
  { level: "Tier 1", name: "General Members" },
];

const GROWTH = [
  {
    title: "Into competitive teams",
    body: "General members who want to compete can be considered for Call of Duty and Rainbow Six Siege rosters. Being active in the community, showing up to events, and playing well with others are the best ways to get noticed.",
  },
  {
    title: "Into team captaincy",
    body: "Competitive players who show consistency and good judgment can be trusted with a roster of their own.",
  },
  {
    title: "Into leadership",
    body: "Leadership grows from within. Members who invest in RSC over time can be considered for leadership roles as the organization expands.",
  },
];

export default function MembershipPage() {
  return (
    <>
      <PageHero
        eyebrow="Membership structure"
        title="Clear ranks. Real room to grow."
        lead="Every member starts in the community, and every role above it is earned. Here is how RSC is organized."
      />

      <section className="py-20">
        <Container className="grid gap-16 lg:grid-cols-2 lg:items-start">
          <div>
            <SectionHeading eyebrow="Hierarchy" title="How RSC is organized" />
            <ol
              className="mt-10 space-y-3"
              aria-label="RSC membership hierarchy, highest to lowest"
            >
              {TIERS.map((tier, i) => (
                <li
                  key={tier.name}
                  className="flex items-center justify-between border border-rsc-line bg-rsc-surface px-6 py-5"
                  style={{ borderLeft: `${4 - i}px solid #6D35A8` }}
                >
                  <span className="font-display text-2xl font-bold tracking-wide uppercase sm:text-3xl">
                    {tier.name}
                  </span>
                  <span className="text-xs tracking-[0.25em] text-rsc-muted uppercase">
                    {tier.level}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div>
            <SectionHeading eyebrow="Growth opportunities" title="Where you can go" />
            <ul className="mt-10 space-y-8">
              {GROWTH.map((g) => (
                <li key={g.title} className="border-t border-rsc-line pt-6">
                  <h3 className="text-2xl">{g.title}</h3>
                  <p className="mt-3 leading-relaxed text-rsc-silver">{g.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <RecruitBand title="Start at Tier 1" cta="Apply now" />
    </>
  );
}
