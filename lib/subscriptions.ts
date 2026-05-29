import type { Transaction, Subscription } from "./types";

// Heuristic recurring-charge detector. A "subscription" is a merchant that
// charges a similar amount on a roughly regular cadence at least twice.
// No network, no ML — just grouping debits by a normalized merchant key.

/** Collapse a description to a stable merchant key (drop refs, dates, ids). */
function merchantKey(description: string): string {
  return description
    .toLowerCase()
    .replace(/upi\/|imps\/|neft\/|ach\/|ecs\/|mandate/gi, " ")
    .replace(/\b\d{4,}\b/g, " ") // long numbers = txn/ref ids
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 3) // first few tokens are usually the brand
    .join(" ");
}

/** Pretty merchant label from the most common raw description in a group. */
function prettyMerchant(descriptions: string[]): string {
  const counts = new Map<string, number>();
  for (const d of descriptions) counts.set(d, (counts.get(d) ?? 0) + 1);
  let best = descriptions[0];
  let max = 0;
  for (const [d, c] of counts) {
    if (c > max) {
      max = c;
      best = d;
    }
  }
  // Trim long UPI strings to something readable.
  return best.length > 40 ? best.slice(0, 40).trim() + "…" : best;
}

function median(nums: number[]): number {
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Average gap in days between consecutive (sorted) dates. */
function avgGapDays(dates: string[]): number {
  if (dates.length < 2) return 0;
  const sorted = [...dates].sort();
  let total = 0;
  for (let i = 1; i < sorted.length; i++) {
    const a = new Date(sorted[i - 1]).getTime();
    const b = new Date(sorted[i]).getTime();
    total += (b - a) / 86_400_000;
  }
  return total / (sorted.length - 1);
}

function cadenceLabel(gapDays: number): string {
  if (gapDays === 0) return "recurring";
  if (gapDays <= 9) return "weekly";
  if (gapDays <= 17) return "fortnightly";
  if (gapDays <= 45) return "monthly";
  if (gapDays <= 100) return "quarterly";
  return "yearly";
}

/**
 * Detect recurring charges. Returns subscriptions sorted by yearly cost (high
 * first), so the worst offenders surface first.
 */
export function detectSubscriptions(transactions: Transaction[]): Subscription[] {
  const debits = transactions.filter((t) => t.type === "debit");

  // Group debits by merchant key.
  const groups = new Map<string, Transaction[]>();
  for (const t of debits) {
    const key = merchantKey(t.description);
    if (!key) continue;
    (groups.get(key) ?? groups.set(key, []).get(key)!).push(t);
  }

  const subs: Subscription[] = [];
  for (const txns of groups.values()) {
    if (txns.length < 2) continue;

    const amounts = txns.map((t) => t.amount);
    const med = median(amounts);
    if (med <= 0) continue;

    // Charges should be similar in size — within ±20% of the median.
    const consistent = amounts.filter((a) => Math.abs(a - med) <= med * 0.2);
    if (consistent.length < 2) continue;

    // Explicit Subscriptions-category items count even on looser cadence;
    // everything else must look periodic (not all on the same day).
    const gap = avgGapDays(txns.map((t) => t.date));
    const isSubsCategory = txns[0].category === "Subscriptions";
    if (!isSubsCategory && gap < 20) continue; // likely just frequent shopping

    subs.push({
      merchant: prettyMerchant(txns.map((t) => t.description)),
      amount: Math.round(med),
      occurrences: txns.length,
      category: txns[0].category,
      cadence: cadenceLabel(gap),
    });
  }

  const yearlyCost = (s: Subscription) => {
    const perYear: Record<string, number> = {
      weekly: 52, fortnightly: 26, monthly: 12, quarterly: 4, yearly: 1, recurring: s.occurrences,
    };
    return s.amount * (perYear[s.cadence] ?? s.occurrences);
  };

  return subs.sort((a, b) => yearlyCost(b) - yearlyCost(a));
}
