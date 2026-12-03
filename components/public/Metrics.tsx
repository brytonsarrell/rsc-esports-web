import { connection } from "next/server";
import { GrowthChart } from "@/components/charts/GrowthChart";
import { StatTile } from "@/components/ui/StatTile";
import { getGrowthHistory, getPublicMetrics } from "@/lib/data/public";
import { formatNumber } from "@/lib/utils";

/*
 * Async pieces of the public pages that read membership metrics. Each is
 * rendered inside <Suspense>: normally the cached data is included in the
 * prerendered page; if the database was unreachable at build time the
 * fallback ships and the real numbers stream in on request.
 */

/**
 * Image builds without a database (Docker: BUILD_WITHOUT_DATABASE=1) mark these
 * sections as request-time up front instead of attempting the fetch. The flag
 * only exists during the build, so at runtime the cached data is used normally.
 */
async function deferWithoutDatabase() {
  if (process.env.BUILD_WITHOUT_DATABASE === "1") await connection();
}

const STAT_LABELS = [
  "Members",
  "Competitive players",
  "Game divisions",
  "Competitive teams",
] as const;

export function StatGrid({ values }: { values: (number | null)[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
      {STAT_LABELS.map((label, i) => (
        <StatTile key={label} label={label} value={values[i] ?? null} />
      ))}
    </div>
  );
}

export async function MetricsBand() {
  await deferWithoutDatabase();
  const m = await getPublicMetrics();
  return (
    <StatGrid
      values={[
        m?.total_members ?? null,
        m?.competitive_players ?? null,
        m?.active_divisions ?? null,
        m?.active_teams ?? null,
      ]}
    />
  );
}

export function DivisionTotalsList({
  totals,
}: {
  totals: { slug: string; name: string; members: number | null }[];
}) {
  return (
    <dl className="mt-10 grid grid-cols-2 gap-6">
      {totals.map((d) => (
        <div key={d.slug} className="border-t border-rsc-line pt-4">
          <dt className="text-sm tracking-wider text-rsc-silver uppercase">{d.name}</dt>
          <dd className="mt-1 font-display text-4xl font-bold tabular-nums">
            {formatNumber(d.members)}
          </dd>
          <dd className="text-xs text-rsc-muted">division members</dd>
        </div>
      ))}
    </dl>
  );
}

export async function DivisionTotals({ fallback }: { fallback: { slug: string; name: string }[] }) {
  await deferWithoutDatabase();
  const m = await getPublicMetrics();
  const totals = m?.divisions ?? fallback.map((d) => ({ ...d, members: null }));
  return <DivisionTotalsList totals={totals} />;
}

/** One division's member total, for division pages. */
export async function DivisionMemberCount({
  slug,
  children,
}: {
  slug: string;
  children: (value: number | null) => React.ReactNode;
}) {
  await deferWithoutDatabase();
  const m = await getPublicMetrics();
  return children(m?.divisions.find((d) => d.slug === slug)?.members ?? null);
}

export async function GrowthChartSection() {
  await deferWithoutDatabase();
  return <GrowthChart data={await getGrowthHistory()} />;
}

export function ChartSkeleton() {
  return <div aria-hidden className="h-[22rem] animate-pulse bg-rsc-raised/40 sm:h-[24rem]" />;
}
