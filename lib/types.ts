// Core domain types for Burn Rate Buddy.
// Everything here lives only in browser memory — no persistence, no server storage.

/** The seven buckets every transaction is sorted into. */
export type Category =
  | "Food"
  | "Transport"
  | "Shopping"
  | "Bills"
  | "Subscriptions"
  | "Entertainment"
  | "Other";

export const CATEGORIES: Category[] = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Subscriptions",
  "Entertainment",
  "Other",
];

/** A single normalized transaction. `amount` is always positive; direction lives in `type`. */
export interface Transaction {
  /** ISO date string (YYYY-MM-DD). */
  date: string;
  description: string;
  /** Positive number, in rupees. */
  amount: number;
  /** "debit" = money out, "credit" = money in. */
  type: "debit" | "credit";
  category: Category;
}

/** Per-category spend, used for charts and the Claude summary. */
export interface CategoryTotal {
  category: Category;
  total: number;
  count: number;
  /** Share of total spend, 0–1. */
  share: number;
}

/** A recurring charge flagged by the subscription detector. */
export interface Subscription {
  merchant: string;
  /** Typical amount per charge. */
  amount: number;
  /** How many times it appears in the statement. */
  occurrences: number;
  category: Category;
  /** Rough cadence label, e.g. "monthly". */
  cadence: string;
}

/** Aggregates for a single calendar month (YYYY-MM). */
export interface MonthSummary {
  /** "2026-05" */
  month: string;
  income: number;
  spend: number;
  surplus: number;
  byCategory: CategoryTotal[];
}

/**
 * The anonymized, summarized payload that actually leaves the browser and is
 * sent to Claude. No raw transaction list, no account numbers — just numbers.
 */
export interface StatementSummary {
  transactionCount: number;
  /** Span of the statement. */
  dateRange: { from: string; to: string };
  totalIncome: number;
  totalSpend: number;
  surplus: number;
  /** Spend split by category across the whole statement. */
  byCategory: CategoryTotal[];
  /** Per-month breakdown, newest last. */
  months: MonthSummary[];
  /** Detected recurring charges. */
  subscriptions: Subscription[];
  /** A few largest individual debits, for grounding. */
  topExpenses: { description: string; amount: number; category: Category; date: string }[];
}

/** A single chat message in the client-side conversation. */
export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** UI-only: attach an inline category chart under this (assistant) message. */
  showChart?: boolean;
  /** UI-only: render this message as an error state. */
  isError?: boolean;
}
