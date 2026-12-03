"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type GrowthPoint = { date: string; members: number; competitive: number };

/**
 * Series colors validated for the dark chart surface (#19171f) with the dataviz
 * palette validator: lightness band, chroma floor, CVD ΔE 13.4, normal-vision ΔE 25,
 * ≥3:1 contrast. Purple = brand accent stepped for dark; aqua = contrasting hue.
 */
const SERIES = [
  { key: "members", label: "Total members", color: "#9F74D9" },
  { key: "competitive", label: "Competitive players", color: "#00A888" },
] as const;

const AXIS = "#9A9EAB";
const GRID = "#2E2A3A";
const SURFACE = "#19171F";

const monthFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});
const dayFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function GrowthChart({ data }: { data: GrowthPoint[] }) {
  if (data.length < 2) {
    return (
      <p className="py-16 text-center text-sm text-rsc-muted">
        Growth history appears here once membership snapshots have been recorded.
      </p>
    );
  }

  const last = data[data.length - 1];

  return (
    <figure className="space-y-4">
      <figcaption className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-rsc-silver">
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-2">
            <span
              aria-hidden
              className="h-0.5 w-5 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            {s.label}
          </span>
        ))}
      </figcaption>

      <div
        className="h-72 w-full sm:h-80"
        role="img"
        aria-label="Line chart of total members and competitive players over time. A data table follows."
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 12, right: 72, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} strokeWidth={1} />
            <XAxis
              dataKey="date"
              tickFormatter={(d: string) => monthFmt.format(new Date(d))}
              tick={{ fill: AXIS, fontSize: 12 }}
              axisLine={{ stroke: GRID }}
              tickLine={false}
              minTickGap={40}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: AXIS, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={40}
            />
            <Tooltip
              content={(props) => (
                <GrowthTooltip active={props.active} payload={props.payload} label={props.label} />
              )}
              cursor={{ stroke: "#BFC3CC", strokeWidth: 1, strokeDasharray: "3 3" }}
              isAnimationActive={false}
            />
            {SERIES.map((s) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5, fill: s.color, stroke: SURFACE, strokeWidth: 2 }}
                isAnimationActive={false}
                label={(props: {
                  x?: number | string;
                  y?: number | string;
                  index?: number;
                  value?: string | number | boolean | null;
                }) =>
                  props.index === data.length - 1 ? (
                    <text
                      key={`${s.key}-end`}
                      x={Number(props.x) + 10}
                      y={Number(props.y)}
                      dy={4}
                      fill="#FFFFFF"
                      fontSize={12}
                      fontWeight={600}
                    >
                      {props.value}
                    </text>
                  ) : (
                    <g key={`${s.key}-${props.index}`} />
                  )
                }
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <details className="group text-sm text-rsc-silver">
        <summary className="cursor-pointer select-none hover:text-white">View data table</summary>
        <div className="mt-3 max-h-64 overflow-auto border border-rsc-line">
          <table className="w-full text-left">
            <caption className="sr-only">Membership growth by week</caption>
            <thead className="sticky top-0 bg-rsc-raised text-xs tracking-wider uppercase">
              <tr>
                <th scope="col" className="px-3 py-2">
                  Week of
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Total members
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Competitive players
                </th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {[...data].reverse().map((p) => (
                <tr key={p.date} className="border-t border-rsc-line">
                  <td className="px-3 py-1.5">{dayFmt.format(new Date(p.date))}</td>
                  <td className="px-3 py-1.5 text-right">{p.members}</td>
                  <td className="px-3 py-1.5 text-right">{p.competitive}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p className="sr-only">
        Latest: {last.members} total members and {last.competitive} competitive players.
      </p>
    </figure>
  );
}

type TooltipProps = {
  active?: boolean;
  payload?: ReadonlyArray<{ dataKey?: unknown; value?: unknown }>;
  label?: unknown;
};

function GrowthTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-44 border border-rsc-line bg-rsc-raised px-3 py-2 text-sm shadow-xl">
      <p className="mb-1.5 text-xs text-rsc-muted">
        Week of {dayFmt.format(new Date(String(label)))}
      </p>
      {SERIES.map((s) => {
        const item = payload.find((p) => p.dataKey === s.key);
        return (
          <p key={s.key} className="flex items-center justify-between gap-4 text-white">
            <span className="inline-flex items-center gap-2 text-rsc-silver">
              <span
                aria-hidden
                className="size-2 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              {s.label}
            </span>
            <span className="font-semibold tabular-nums">
              {item?.value != null ? String(item.value) : "—"}
            </span>
          </p>
        );
      })}
    </div>
  );
}
