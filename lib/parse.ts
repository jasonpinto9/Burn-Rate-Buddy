import Papa from "papaparse";
import type { Transaction } from "./types";
import { categorize } from "./categorize";

// Browser-side statement parsing. Raw file bytes never leave the device —
// only the summarized output (see lib/summarize.ts) is ever sent to Claude.

/** Thrown when a file can be read but yields zero usable transactions. */
export class EmptyStatementError extends Error {
  constructor(message = "No transactions found in this file.") {
    super(message);
    this.name = "EmptyStatementError";
  }
}

// --- Header detection -------------------------------------------------------
// Bank CSVs disagree on column names. We match by substring, case-insensitive.

const HEADER_HINTS = {
  date: ["date", "txn date", "transaction date", "value date", "posted"],
  description: [
    "description", "narration", "particulars", "details", "remarks",
    "transaction", "merchant", "payee", "note",
  ],
  amount: ["amount", "amt", "value", "transaction amount"],
  debit: ["debit", "withdrawal", "withdrawl", "dr", "paid out", "money out"],
  credit: ["credit", "deposit", "dr/cr", "paid in", "money in"],
  type: ["type", "dr/cr", "cr/dr", "indicator", "transaction type"],
};

function findHeader(headers: string[], hints: string[]): string | null {
  const lower = headers.map((h) => h.trim().toLowerCase());
  for (const hint of hints) {
    const idx = lower.findIndex((h) => h === hint);
    if (idx !== -1) return headers[idx];
  }
  // Fall back to substring match.
  for (const hint of hints) {
    const idx = lower.findIndex((h) => h.includes(hint));
    if (idx !== -1) return headers[idx];
  }
  return null;
}

// --- Value cleaning ---------------------------------------------------------

/** Strip ₹, commas, whitespace and Dr/Cr suffixes; return a positive magnitude or null. */
function cleanAmount(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  let s = String(raw).trim();
  if (!s) return null;
  // Remove currency symbols, commas, spaces, and trailing Dr/Cr markers.
  s = s.replace(/[₹$,\s]/g, "").replace(/(dr|cr)\.?$/i, "");
  // Parentheses sometimes denote negatives, e.g. (1,200).
  const negativeByParen = /^\(.*\)$/.test(s);
  s = s.replace(/[()]/g, "");
  const n = parseFloat(s);
  if (isNaN(n)) return null;
  const magnitude = Math.abs(n);
  return negativeByParen ? -magnitude : n;
}

/** Parse messy date strings into ISO YYYY-MM-DD. Assumes day-first (Indian convention). */
export function normalizeDate(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  if (!s) return null;

  const months: Record<string, number> = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
  };

  // 14-May-2026 / 14 May 26 / 14-May-26
  const mon = s.match(/^(\d{1,2})[-\s/]([A-Za-z]{3,})[-\s/](\d{2,4})$/);
  if (mon) {
    const day = +mon[1];
    const month = months[mon[2].slice(0, 3).toLowerCase()];
    let year = +mon[3];
    if (year < 100) year += 2000;
    if (month) return iso(year, month, day);
  }

  // Numeric separators: DD/MM/YYYY, DD-MM-YYYY, or YYYY-MM-DD.
  const parts = s.split(/[-/.]/).map((p) => p.trim());
  if (parts.length === 3) {
    let day: number, month: number, year: number;
    if (parts[0].length === 4) {
      // YYYY-MM-DD
      [year, month, day] = [+parts[0], +parts[1], +parts[2]];
    } else {
      // DD/MM/YYYY (day-first)
      [day, month, year] = [+parts[0], +parts[1], +parts[2]];
      if (year < 100) year += 2000;
    }
    if (day && month && year && month <= 12 && day <= 31) {
      return iso(year, month, day);
    }
  }

  // Last resort: let the engine try.
  const d = new Date(s);
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return null;
}

function iso(year: number, month: number, day: number): string {
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

// --- Row -> Transaction -----------------------------------------------------

interface ColumnMap {
  date: string | null;
  description: string | null;
  amount: string | null;
  debit: string | null;
  credit: string | null;
  type: string | null;
}

function rowToTransaction(
  row: Record<string, string>,
  cols: ColumnMap
): Transaction | null {
  const date = cols.date ? normalizeDate(row[cols.date]) : null;
  const description = cols.description ? String(row[cols.description] ?? "").trim() : "";
  if (!date || !description) return null;

  let amount: number | null = null;
  let type: "debit" | "credit" = "debit";

  if (cols.debit || cols.credit) {
    // Separate debit/credit columns.
    const debit = cols.debit ? cleanAmount(row[cols.debit]) : null;
    const credit = cols.credit ? cleanAmount(row[cols.credit]) : null;
    if (debit && debit !== 0) {
      amount = Math.abs(debit);
      type = "debit";
    } else if (credit && credit !== 0) {
      amount = Math.abs(credit);
      type = "credit";
    }
  } else if (cols.amount) {
    // Single amount column. Sign or a separate type indicator decides direction.
    const signed = cleanAmount(row[cols.amount]);
    if (signed !== null) {
      amount = Math.abs(signed);
      if (cols.type) {
        const t = String(row[cols.type] ?? "").trim().toLowerCase();
        type = /cr|credit|deposit|in/.test(t) ? "credit" : "debit";
      } else {
        // No indicator: negative = money out, positive = money in.
        type = signed < 0 ? "debit" : "credit";
      }
    }
  }

  if (amount === null || amount === 0) return null;

  return { date, description, amount, type, category: categorize(description) };
}

// --- Public API -------------------------------------------------------------

/**
 * Parse any supported statement file into normalized transactions.
 * Dispatches by extension; the PDF path is dynamically imported so pdfjs-dist
 * stays out of the bundle until a PDF is actually dropped.
 */
export async function parseStatement(file: File): Promise<Transaction[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    const { parsePDF } = await import("./pdf");
    return parsePDF(file);
  }
  if (name.endsWith(".csv") || file.type === "text/csv" || file.type === "") {
    return parseCSV(file);
  }
  throw new Error("Unsupported file type. Please upload a CSV or PDF statement.");
}

/** Parse a CSV File (browser) into normalized, categorized transactions. */
export function parseCSV(file: File): Promise<Transaction[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.trim(),
      complete: (results) => {
        try {
          const headers = results.meta.fields ?? [];
          if (headers.length === 0) {
            return reject(new EmptyStatementError("This file has no header row."));
          }
          const cols: ColumnMap = {
            date: findHeader(headers, HEADER_HINTS.date),
            description: findHeader(headers, HEADER_HINTS.description),
            amount: findHeader(headers, HEADER_HINTS.amount),
            debit: findHeader(headers, HEADER_HINTS.debit),
            credit: findHeader(headers, HEADER_HINTS.credit),
            type: findHeader(headers, HEADER_HINTS.type),
          };
          if (!cols.date || !cols.description) {
            return reject(
              new Error(
                "Couldn't find date and description columns. Expected headers like 'Date' and 'Narration'."
              )
            );
          }
          const txns = results.data
            .map((row) => rowToTransaction(row, cols))
            .filter((t): t is Transaction => t !== null)
            .sort((a, b) => a.date.localeCompare(b.date));
          if (txns.length === 0) {
            return reject(new EmptyStatementError());
          }
          resolve(txns);
        } catch (err) {
          reject(err instanceof Error ? err : new Error("Failed to parse CSV."));
        }
      },
      error: (err) => reject(new Error(`Couldn't read the file: ${err.message}`)),
    });
  });
}
