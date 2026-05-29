"use client";

import { useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { CategoryTotal, Category } from "@/lib/types";
import { formatINR, formatPercent } from "@/lib/format";

// Inline category breakdown — toggles between a donut and a horizontal bar.
// Colors are drawn from the ember/gold/mint palette so it sits inside the theme.

const CATEGORY_COLORS: Record<Category, string> = {
  Food: "#ef5a23",
  Transport: "#e0a13a",
  Shopping: "#c2410c",
  Bills: "#6f655a",
  Subscriptions: "#9333ea",
  Entertainment: "#0ea5a3",
  Other: "#b8ad9e",
};

interface Props {
  data: CategoryTotal[];
  /** Total spend, used to render the center label of the donut. */
  total: number;
}

export default function SpendingChart({ data, total }: Props) {
  const [view, setView] = useState<"donut" | "bar">("donut");

  if (data.length === 0) {
    return (
      <p className="text-sm text-ink-soft">No spending to chart yet.</p>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
          Where it goes
        </span>
        <div className="flex rounded-full bg-paper-deep p-0.5 text-xs font-medium">
          <button
            onClick={() => setView("donut")}
            className={`rounded-full px-3 py-1 transition ${
              view === "donut" ? "bg-surface text-ink shadow-sm" : "text-ink-soft"
            }`}
          >
            Donut
          </button>
          <button
            onClick={() => setView("bar")}
            className={`rounded-full px-3 py-1 transition ${
              view === "bar" ? "bg-surface text-ink shadow-sm" : "text-ink-soft"
            }`}
          >
            Bars
          </button>
        </div>
      </div>

      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {view === "donut" ? (
            <PieChart>
              <Pie
                data={data}
                dataKey="total"
                nameKey="category"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={80}
                paddingAngle={2}
                stroke="none"
              >
                {data.map((d) => (
                  <Cell key={d.category} fill={CATEGORY_COLORS[d.category]} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip total={total} />} />
            </PieChart>
          ) : (
            <BarChart
              data={data}
              layout="vertical"
              margin={{ left: 8, right: 16, top: 4, bottom: 4 }}
            >
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="category"
                width={86}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: "#6f655a" }}
              />
              <Tooltip
                cursor={{ fill: "rgba(0,0,0,0.04)" }}
                content={<ChartTooltip total={total} />}
              />
              <Bar dataKey="total" radius={[0, 6, 6, 0]} barSize={16}>
                {data.map((d) => (
                  <Cell key={d.category} fill={CATEGORY_COLORS[d.category]} />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Legend with real numbers */}
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        {data.map((d) => (
          <li key={d.category} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: CATEGORY_COLORS[d.category] }}
            />
            <span className="text-ink-soft">{d.category}</span>
            <span className="ml-auto font-medium tabular-nums text-ink">
              {formatINR(d.total)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ payload: CategoryTotal }>;
  total: number;
}

function ChartTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-ink">{d.category}</p>
      <p className="text-ink-soft">
        {formatINR(d.total)} · {formatPercent(d.share)} · {d.count} txns
      </p>
    </div>
  );
}
