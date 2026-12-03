import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { GrowthPoint } from "@/components/charts/GrowthChart";

export type PublicMetrics = {
  total_members: number;
  competitive_players: number;
  active_divisions: number;
  active_teams: number;
  divisions: { slug: string; name: string; short_name: string; members: number }[];
};

export const PUBLIC_METRICS_TAG = "public-metrics";

/**
 * Aggregate totals only (style guide §2). Cached for an hour and refreshed on
 * demand when leadership approves members or changes teams.
 *
 * If Supabase is unreachable (e.g. a Docker image build, where the database
 * isn't running yet) the failure gets the short `seconds` lifetime. That keeps
 * it out of the prerendered shell, so the section streams in at request time
 * instead of showing "—" for an hour.
 */
export async function getPublicMetrics(): Promise<PublicMetrics | null> {
  "use cache";
  cacheTag(PUBLIC_METRICS_TAG);

  const { data, error } = await safeRpc(() => createPublicClient().rpc("get_public_metrics"));
  if (error || !data) {
    cacheLife("seconds");
    console.warn("get_public_metrics unavailable:", error);
    return null;
  }
  cacheLife("hours");
  return data as unknown as PublicMetrics;
}

export async function getGrowthHistory(): Promise<GrowthPoint[]> {
  "use cache";
  cacheTag(PUBLIC_METRICS_TAG);

  const { data, error } = await safeRpc(() => createPublicClient().rpc("get_growth_history"));
  if (error || !data) {
    cacheLife("seconds");
    console.warn("get_growth_history unavailable:", error);
    return [];
  }
  cacheLife("hours");
  return data.map((row) => ({
    date: row.snapshot_date,
    members: row.total_members,
    competitive: row.competitive_players,
  }));
}

async function safeRpc<T>(
  call: () => PromiseLike<{ data: T | null; error: { message: string } | null }>,
) {
  try {
    const { data, error } = await call();
    return { data, error: error?.message ?? null };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : String(err) };
  }
}
