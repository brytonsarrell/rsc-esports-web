import Link from "next/link";
import { Suspense } from "react";
import { HeroBackdrop } from "@/components/layout/PageHero";
import { RecruitBand } from "@/components/layout/RecruitBand";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Eyebrow, SectionHeading } from "@/components/ui/Eyebrow";
import {
  ChartSkeleton,
  DivisionTotals,
  DivisionTotalsList,
  GrowthChartSection,
  MetricsBand,
  StatGrid,
} from "@/components/public/Metrics";
import { divisions } from "@/content/divisions";

const divisionNames = divisions.map((d) => ({ slug: d.slug, name: d.name }));

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-rsc-line bg-rsc-ink">
        <HeroBackdrop />
        <Container className="relative flex min-h-[78svh] flex-col justify-center py-24">
          <Eyebrow className="mb-6">RSC Esports · Call of Duty · Rainbow Six Siege</Eyebrow>
          <h1 className="max-w-5xl text-6xl leading-[0.9] text-shadow-hero sm:text-7xl lg:text-8xl">
            Rogue Shadow <span className="text-rsc-purple-tint">Company</span>
          </h1>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-rsc-silver sm:text-xl">
            A competitive esports organization built on discipline, preparation, and a community
            that shows up. We give every member a clear path from their first lobby to a starting
            roster.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/recruitment" size="lg">
              Join RSC
            </ButtonLink>
            <ButtonLink href="/divisions" variant="secondary" size="lg">
              Explore divisions
            </ButtonLink>
          </div>
        </Container>
      </section>

      {/* Live metrics */}
      <section aria-labelledby="metrics-heading" className="border-b border-rsc-line bg-rsc-black">
        <Container className="py-14">
          <h2 id="metrics-heading" className="sr-only">
            RSC by the numbers
          </h2>
          <Suspense fallback={<StatGrid values={[]} />}>
            <MetricsBand />
          </Suspense>
        </Container>
      </section>

      {/* Divisions — both games together in one clean text section */}
      <section className="py-24">
        <Container>
          <SectionHeading
            eyebrow="Game divisions"
            title="Two games. One standard."
            lead="RSC competes in Call of Duty and Rainbow Six Siege. Different games, same expectations: show up prepared, communicate clearly, and play for the team."
          />
          <div className="mt-14 grid gap-px border border-rsc-line bg-rsc-line md:grid-cols-2">
            {divisions.map((d) => (
              <article key={d.slug} className="flex flex-col bg-rsc-black p-8 sm:p-10">
                <p className="font-display text-sm font-semibold tracking-[0.25em] text-rsc-purple-tint uppercase">
                  {d.shortName} Division
                </p>
                <h3 className="mt-3 text-4xl">{d.name}</h3>
                <p className="mt-2 font-medium text-white">{d.tagline}</p>
                <p className="mt-4 flex-1 leading-relaxed text-rsc-silver">{d.summary}</p>
                <Link
                  href={`/divisions/${d.slug}`}
                  className="mt-8 inline-flex items-center gap-2 font-display text-base font-semibold tracking-wider text-rsc-purple-tint uppercase hover:text-white"
                >
                  {d.name} division <span aria-hidden>→</span>
                </Link>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* Growth */}
      <section
        aria-labelledby="growth-heading"
        className="border-y border-rsc-line bg-rsc-ink py-24"
      >
        <Container className="grid gap-12 lg:grid-cols-[1fr_2fr] lg:items-start">
          <div>
            <Eyebrow className="mb-4">Growth</Eyebrow>
            <h2 id="growth-heading" className="text-4xl leading-none sm:text-5xl">
              Built steadily
            </h2>
            <p className="mt-5 leading-relaxed text-rsc-silver">
              Overall membership and competitive players over time. Totals update automatically as
              RSC grows.
            </p>
            <Suspense fallback={<DivisionTotalsList totals={divisionNames.map((d) => ({ ...d, members: null }))} />}>
              <DivisionTotals fallback={divisionNames} />
            </Suspense>
          </div>
          <Card className="p-5 sm:p-8">
            <h3 className="mb-5 text-2xl">Membership growth</h3>
            <Suspense fallback={<ChartSkeleton />}>
              <GrowthChartSection />
            </Suspense>
          </Card>
        </Container>
      </section>

      {/* Path */}
      <section className="py-24">
        <Container>
          <SectionHeading
            eyebrow="Your path in RSC"
            title="From recruit to roster"
            lead="Everyone starts in the community. Competitive teams and leadership roles are earned from there."
          />
          <ol className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                title: "Apply",
                body: "Sign in with Discord and tell us about yourself as a player.",
              },
              {
                step: "02",
                title: "Join the community",
                body: "Once approved, take part in game nights, custom matches, and events.",
              },
              {
                step: "03",
                title: "Compete",
                body: "Earn a spot on a Call of Duty or Rainbow Six Siege roster.",
              },
              {
                step: "04",
                title: "Lead",
                body: "Step up as a Team Captain and help build the next generation.",
              },
            ].map((s) => (
              <li key={s.step} className="border-t-2 border-rsc-purple pt-5">
                <p className="font-display text-sm font-bold tracking-[0.25em] text-rsc-purple-tint">
                  {s.step}
                </p>
                <h3 className="mt-2 text-2xl">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-rsc-silver">{s.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10">
            <Link
              href="/membership"
              className="text-sm font-semibold text-rsc-purple-tint hover:text-white"
            >
              See the membership structure →
            </Link>
          </p>
        </Container>
      </section>

      <RecruitBand />
    </>
  );
}
