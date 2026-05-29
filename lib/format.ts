// Indian-locale formatting helpers. Used everywhere numbers are shown to the user.

/**
 * Format a number as Indian Rupees with lakh/crore digit grouping (e.g. ₹1,23,456).
 * Drops paise by default since bank statements rarely need them in conversation.
 */
export function formatINR(amount: number, opts: { paise?: boolean } = {}): string {
  const fractionDigits = opts.paise ? 2 : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits,
  }).format(amount);
}

/** Bare Indian-grouped number without the currency symbol (e.g. 1,23,456). */
export function formatIndianNumber(value: number): string {
  return new Intl.NumberFormat("en-IN").format(value);
}

/** "2026-05" -> "May 2026" */
export function formatMonth(month: string): string {
  const [year, m] = month.split("-").map(Number);
  if (!year || !m) return month;
  const d = new Date(Date.UTC(year, m - 1, 1));
  return d.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** "2026-05-14" -> "14 May" */
export function formatDay(iso: string): string {
  const d = new Date(iso + "T00:00:00Z");
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}

/** 0.42 -> "42%" */
export function formatPercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}
