import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHero } from "@/components/layout/PageHero";
import { RecruitBand } from "@/components/layout/RecruitBand";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/Eyebrow";
import { StatTile } from "@/components/ui/StatTile";
import { type DivisionContent, getDivision } from "@/content/divisions";
import { DivisionMemberCount } from "@/components/public/Metrics";

export function divisionMetadata(slug: DivisionContent["slug"]): Metadata {
  const division = getDivision(slug)!;
  return { title: `${division.name} Division`, description: division.summary };
}

/** Public division introduction — no rosters, records, or leadership names (style guide §2, §6). */
export function DivisionView({ slug }: { slug: DivisionContent["slug"] }) {
  const division = getDivision(slug);
  if (!division) notFound();

  return (
    <>
      <PageHero
        eyebrow={`${division.shortName} Division`}
        title={division.name}
        lead={division.tagline}
      >
        <ButtonLink href="/recruitment">Join the {division.shortName} division</ButtonLink>
        <ButtonLink href="/divisions" variant="secondary">
          All divisions
        </ButtonLink>
      </PageHero>

      <section className="py-20">
        <Container className="grid gap-14 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-5 text-lg leading-relaxed text-rsc-silver">
            {division.intro.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </div>
          <div className="lg:pt-2">
            <Suspense
              fallback={<StatTile label={`${division.shortName} division members`} value={null} />}
            >
              <DivisionMemberCount slug={division.slug}>
                {(value) => (
                  <StatTile label={`${division.shortName} division members`} value={value} />
                )}
              </DivisionMemberCount>
            </Suspense>
          </div>
        </Container>
      </section>

      <section className="border-t border-rsc-line bg-rsc-ink py-20">
        <Container>
          <SectionHeading eyebrow="How the division runs" title={`Inside ${division.shortName}`} />
          <ul className="mt-12 grid gap-6 md:grid-cols-3">
            {division.focus.map((f) => (
              <li key={f.title} className="border border-rsc-line bg-rsc-surface p-7">
                <h3 className="text-2xl">{f.title}</h3>
                <p className="mt-3 leading-relaxed text-rsc-silver">{f.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <RecruitBand title={`Compete in ${division.shortName} with RSC`} />
    </>
  );
}
