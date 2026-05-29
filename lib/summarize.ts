import type {
  Transaction,
  StatementSummary,
  CategoryTotal,
  MonthSummary,
  Category,
} from "./types";
import { CATEGORIES } from "./types";
import { detectSubscriptions } from "./subscriptions";

// Turns the raw (browser-only) transaction list into the compact, anonymized
// summary that is the ONLY thing sent over the network to Claude. No individual
// transaction descriptions are sent except a handful of top expenses for
// grounding — and even those carry no account numbers or balances.

function categoryTotals(debits: Transaction[]): CategoryTotal[] {
  const totals = new Map<Category, { total: number; count: number }>();
  for (const c of CATEGORIES) totals.set(c, { total: 0, count: 0 });
  let grand = 0;
  for (const t of debits) {
    const entry = totals.get(t.category)!;
    entry.total += t.amount;
    entry.count += 1;
    grand += t.amount;
  }
  return CATEGORIES.map((category) => {
    const { total, count } = totals.get(category)!;
    return {
      category,
      total: Math.round(total),
      count,
      share: grand > 0 ? total / grand : 0,
    };
  })
    .filter((c) => c.count > 0)
    .sort((a, b) => b.total - a.total);
}

function monthOf(isoDate: string): string {
  return isoDate.slice(0, 7); // YYYY-MM
}

function buildMonths(transactions: Transaction[]): MonthSummary[] {
  const byMonth = new Map<string, Transaction[]>();
  for (const t of transactions) {
    const m = monthOf(t.date);
    (byMonth.get(m) ?? byMonth.set(m, []).get(m)!).push(t);
  }
  return [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, txns]) => {
      const income = txns
        .filter((t) => t.type === "credit")
        .reduce((s, t) => s + t.amount, 0);
      const spend = txns
        .filter((t) => t.type === "debit")
        .reduce((s, t) => s + t.amount, 0);
      return {
        month,
        income: Math.round(income),
        spend: Math.round(spend),
        surplus: Math.round(income - spend),
        byCategory: categoryTotals(txns.filter((t) => t.type === "debit")),
      };
    });
}

/** Build the anonymized summary from a normalized transaction list. */
export function summarize(transactions: Transaction[]): StatementSummary {
  const debits = transactions.filter((t) => t.type === "debit");
  const credits = transactions.filter((t) => t.type === "credit");

  const totalSpend = debits.reduce((s, t) => s + t.amount, 0);
  const totalIncome = credits.reduce((s, t) => s + t.amount, 0);

  const dates = transactions.map((t) => t.date).sort();

  const topExpenses = [...debits]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8)
    .map((t) => ({
      description: t.description,
      amount: Math.round(t.amount),
      category: t.category,
      date: t.date,
    }));

  return {
    transactionCount: transactions.length,
    dateRange: { from: dates[0] ?? "", to: dates[dates.length - 1] ?? "" },
    totalIncome: Math.round(totalIncome),
    totalSpend: Math.round(totalSpend),
    surplus: Math.round(totalIncome - totalSpend),
    byCategory: categoryTotals(debits),
    months: buildMonths(transactions),
    subscriptions: detectSubscriptions(transactions),
    topExpenses,
  };
}

/** Average monthly surplus, used by the affordability check. */
export function monthlySurplus(summary: StatementSummary): number {
  if (summary.months.length === 0) return summary.surplus;
  const total = summary.months.reduce((s, m) => s + m.surplus, 0);
  return Math.round(total / summary.months.length);
}
