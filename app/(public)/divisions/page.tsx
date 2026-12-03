import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHero } from "@/components/layout/PageHero";
import { RecruitBand } from "@/components/layout/RecruitBand";
import { Container } from "@/components/ui/Container";
import { divisions } from "@/content/divisions";
import { DivisionMemberCount } from "@/components/public/Metrics";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Game Divisions",
  description:
    "RSC competes in Call of Duty and Rainbow Six Siege. Learn about each division and how to join.",
};

export default function DivisionsPage() {

  return (
    <>
      <PageHero
        eyebrow="Game divisions"
        title="Call of Duty & Rainbow Six Siege"
        lead="RSC is organized into two game divisions. Each runs its own competitive rosters while sharing one community, one standard, and one path to leadership."
      />
      <section className="py-20">
        <Container className="space-y-px border border-rsc-line bg-rsc-line">
          {divisions.map((d) => (
            <article
              key={d.slug}
              className="grid gap-8 bg-rsc-black p-8 sm:p-12 lg:grid-cols-[2fr_1fr] lg:items-center"
            >
              <div>
                <p className="font-display text-sm font-semibold tracking-[0.25em] text-rsc-purple-tint uppercase">
                  {d.shortName} Division
                </p>
                <h2 className="mt-3 text-5xl leading-none">{d.name}</h2>
                <p className="mt-3 text-lg font-medium">{d.tagline}</p>
                <p className="mt-4 max-w-2xl leading-relaxed text-rsc-silver">{d.summary}</p>
                <Link
                  href={`/divisions/${d.slug}`}
                  className="mt-8 inline-flex items-center gap-2 font-display text-base font-semibold tracking-wider text-rsc-purple-tint uppercase hover:text-white"
                >
                  Enter the {d.shortName} division <span aria-hidden>→</span>
                </Link>
              </div>
              <div className="border-l-2 border-rsc-purple pl-6">
                <p className="font-display text-6xl font-bold tabular-nums">
                  <Suspense fallback={formatNumber(null)}>
                    <DivisionMemberCount slug={d.slug}>{(value) => formatNumber(value)}</DivisionMemberCount>
                  </Suspense>
                </p>
                <p className="mt-1 text-sm tracking-wider text-rsc-silver uppercase">
                  Division members
                </p>
              </div>
            </article>
          ))}
        </Container>
      </section>
      <RecruitBand />
    </>
  );
}
