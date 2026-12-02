import { ResponsiveContainer, AreaChart, Area, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ComposedChart } from "recharts";
import { compact } from "@/lib/format";

const axis = { stroke: "var(--muted-foreground)", fontSize: 12, tickLine: false, axisLine: false } as const;
const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 } };
export type Series = { key: string; label: string; color?: string; type?: "bar" | "line" | "area" };
const pal = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

export function MultiChart({
  data,
  x,
  series,
  height = 240,
  money,
  fmt,
  ariaSummary,
}: {
  data: Record<string, unknown>[];
  x: string;
  series: Series[];
  height?: number;
  money?: boolean;
  fmt?: (v: number) => string;
  ariaSummary?: string;
}) {
  const f = fmt ?? ((v: number) => (money ? `₹${compact(v)}` : compact(v)));
  const chartSummary =
    ariaSummary ??
    `${series.map((item) => item.label).join(" and ")} chart with ${data.length} data points indexed by ${x}.`;
  return (
    <figure aria-label={chartSummary} style={{ height }} className="w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey={x} {...axis} minTickGap={16} />
          <YAxis {...axis} tickFormatter={f} width={64} />
          <Tooltip {...tip} formatter={(v: number) => f(v)} />
          {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" iconSize={8} />}
          {series.map((s, i) => {
            const color = s.color ?? pal[i % pal.length];
            if (s.type === "bar") return <Bar key={s.key} dataKey={s.key} name={s.label} fill={color} radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false} />;
            if (s.type === "area") return <Area key={s.key} dataKey={s.key} name={s.label} stroke={color} fill={color} fillOpacity={0.12} strokeWidth={2} type="monotone" isAnimationActive={false} />;
            return <Line key={s.key} dataKey={s.key} name={s.label} stroke={color} strokeWidth={2} dot={false} type="monotone" isAnimationActive={false} />;
          })}
        </ComposedChart>
      </ResponsiveContainer>
    </figure>
  );
}
export { AreaChart, LineChart, BarChart };
