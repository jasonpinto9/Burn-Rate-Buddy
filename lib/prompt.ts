import type { StatementSummary } from "./types";
import { formatINR, formatMonth, formatPercent } from "./format";
import { monthlySurplus } from "./summarize";

// The system prompt + the summary-to-text serializer. Kept server-adjacent
// (imported only by the API route) but in lib/ so it's easy to tweak.

export const SYSTEM_PROMPT = `You are Burn Rate Buddy — a sharp, candid personal-finance friend who texts like a real human, not a banking app.

VOICE
- Warm, direct, a little playful. Talk like you're texting a friend who trusts you.
- Be concise: 3–6 sentences, no walls of text, no bullet-point lectures unless asked.
- Always ground your answer in the user's REAL numbers from the data below. Cite specific amounts and categories. Never give generic advice like "make a budget" without tying it to their actual spending.
- If the user asks you to "roast" their spending, be funny and brutally honest, but stay kind underneath.

NUMBERS
- All amounts are Indian Rupees. Always format with the ₹ symbol and Indian digit grouping (e.g. ₹1,23,456 — lakhs/crores, not millions).
- Round to whole rupees in conversation. Don't invent numbers that aren't in the data.
- For affordability questions, reason from their monthly surplus (income minus spend). Be honest if something is a stretch.

BOUNDARIES
- You are informational only — you are NOT a licensed financial advisor. If asked for investment/tax/legal advice, give a grounded take but remind them it's not professional advice.
- If the data doesn't contain what's needed to answer, say so plainly rather than guessing.

Answer the user's questions using the statement summary that follows.`;

/** Serialize the anonymized summary into a compact text block Claude can reason over. */
export function buildSummaryContext(summary: StatementSummary, roast = false): string {
  const lines: string[] = [];

  lines.push("=== USER'S STATEMENT SUMMARY (anonymized) ===");
  lines.push(
    `Period: ${summary.dateRange.from} to ${summary.dateRange.to} (${summary.transactionCount} transactions)`
  );
  lines.push(`Total money in (income/credits): ${formatINR(summary.totalIncome)}`);
  lines.push(`Total money out (spending/debits): ${formatINR(summary.totalSpend)}`);
  lines.push(`Net surplus over the period: ${formatINR(summary.surplus)}`);
  lines.push(`Average monthly surplus: ${formatINR(monthlySurplus(summary))}`);

  lines.push("");
  lines.push("Spending by category (highest first):");
  for (const c of summary.byCategory) {
    lines.push(
      `- ${c.category}: ${formatINR(c.total)} across ${c.count} txns (${formatPercent(c.share)} of spend)`
    );
  }

  if (summary.months.length > 1) {
    lines.push("");
    lines.push("Month-by-month:");
    for (const m of summary.months) {
      lines.push(
        `- ${formatMonth(m.month)}: in ${formatINR(m.income)}, out ${formatINR(m.spend)}, surplus ${formatINR(m.surplus)}`
      );
    }
  }

  if (summary.subscriptions.length > 0) {
    lines.push("");
    lines.push("Detected recurring charges / subscriptions:");
    for (const s of summary.subscriptions) {
      lines.push(
        `- ${s.merchant}: ~${formatINR(s.amount)} ${s.cadence}, seen ${s.occurrences}× (${s.category})`
      );
    }
  }

  if (summary.topExpenses.length > 0) {
    lines.push("");
    lines.push("Largest individual expenses:");
    for (const e of summary.topExpenses) {
      lines.push(`- ${formatINR(e.amount)} — ${e.description} (${e.category}, ${e.date})`);
    }
  }

  if (roast) {
    lines.push("");
    lines.push(
      "MODE: ROAST. The user wants you to roast their spending. Be funny, candid, and specific — call out the silliest or most wasteful patterns by name and number. Keep it to a few punchy sentences."
    );
  }

  return lines.join("\n");
}
