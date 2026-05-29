"use client";

import { useState } from "react";
import type { StatementSummary } from "@/lib/types";
import { formatINR } from "@/lib/format";
import { monthlySurplus } from "@/lib/summarize";
import SpendingChart from "./SpendingChart";

// Left-rail (desktop) / collapsible (mobile) snapshot of the statement:
// money in/out/surplus, the category donut, and detected subscriptions.

interface Props {
  summary: StatementSummary;
}

export default function InsightsPanel({ summary }: Props) {
  const [open, setOpen] = useState(false);
  const surplus = summary.surplus;

  return (
    <aside className="lg:w-[340px] lg:shrink-0">
      {/* Mobile toggle */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="mb-3 flex w-full items-center justify-between rounded-xl border border-line bg-surface px-4 py-3 text-sm font-semibold text-ink shadow-sm lg:hidden"
      >
        <span>Spending snapshot</span>
        <span className="text-ink-faint">{open ? "Hide ▲" : "Show ▼"}</span>
      </button>

      <div className={`space-y-4 ${open ? "block" : "hidden"} lg:block`}>
        {/* Stat cards */}
        <div className="grid grid-cols-3 gap-2.5">
          <Stat label="In" value={formatINR(summary.totalIncome)} tone="mint" />
          <Stat label="Out" value={formatINR(summary.totalSpend)} tone="ember" />
          <Stat
            label="Surplus"
            value={formatINR(surplus)}
            tone={surplus >= 0 ? "mint" : "ember"}
          />
        </div>

        <p className="px-1 text-xs text-ink-soft">
          {summary.transactionCount} transactions ·{" "}
          {formatINR(monthlySurplus(summary))} avg monthly surplus
        </p>

        {/* Chart */}
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
          <SpendingChart data={summary.byCategory} total={summary.totalSpend} />
        </div>

        {/* Subscriptions */}
        {summary.subscriptions.length > 0 && (
          <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-ink-faint">
              Recurring charges
            </h3>
            <ul className="space-y-2">
              {summary.subscriptions.slice(0, 6).map((s) => (
                <li
                  key={s.merchant}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span className="truncate text-ink-soft" title={s.merchant}>
                    {s.merchant}
                  </span>
                  <span className="shrink-0 font-medium tabular-nums text-ink">
                    {formatINR(s.amount)}
                    <span className="ml-1 text-xs font-normal text-ink-faint">
                      /{s.cadence}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "mint" | "ember";
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-3 py-3 shadow-sm">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
        {label}
      </p>
      <p
        className={`mt-1 font-display text-[15px] font-semibold tabular-nums leading-tight ${
          tone === "mint" ? "text-mint" : "text-ember-deep"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
