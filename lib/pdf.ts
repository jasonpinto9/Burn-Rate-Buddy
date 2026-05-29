import type { Transaction } from "./types";
import { categorize } from "./categorize";
import { normalizeDate, EmptyStatementError } from "./parse";

// Best-effort browser-side PDF statement parsing using pdfjs-dist.
//
// PDFs are far messier than CSVs — every bank lays them out differently — so
// this is intentionally lenient and falls back loudly. The CSV path is the
// reliable one; this is a bonus. The PDF bytes never leave the browser; only
// the pdf.js *worker code* is fetched from a CDN.

interface TextItem {
  str: string;
  transform: number[]; // [a,b,c,d,e,f] — e = x, f = y
}

/** Pull text out of every page, reconstructing lines by their y-position. */
async function extractLines(buffer: ArrayBuffer): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist");
  // Pin the worker to the exact installed version (code only, not data).
  pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

  const doc = await pdfjs.getDocument({ data: buffer }).promise;
  const lines: string[] = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const items = content.items as TextItem[];

    // Group items into rows by rounded y, then order each row left-to-right.
    const rows = new Map<number, TextItem[]>();
    for (const item of items) {
      if (!item.str.trim()) continue;
      const y = Math.round(item.transform[5]);
      (rows.get(y) ?? rows.set(y, []).get(y)!).push(item);
    }

    [...rows.entries()]
      .sort(([a], [b]) => b - a) // top of page first
      .forEach(([, rowItems]) => {
        const line = rowItems
          .sort((a, b) => a.transform[4] - b.transform[4])
          .map((i) => i.str)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
        if (line) lines.push(line);
      });
  }

  return lines;
}

// A currency-like number: 1,23,456.78 / 1234.56 / 1,234
const AMOUNT_RE = /(?:₹\s?)?-?\d[\d,]*(?:\.\d{1,2})?/g;
// A leading date token in common Indian formats.
const DATE_RE =
  /^(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{1,2}[-\s][A-Za-z]{3,}[-\s]\d{2,4}|\d{4}-\d{2}-\d{2})/;

function toNumber(raw: string): number {
  return parseFloat(raw.replace(/[₹,\s]/g, ""));
}

/** Turn a reconstructed line into a transaction, or null if it isn't one. */
function lineToTransaction(line: string): Transaction | null {
  const dateMatch = line.match(DATE_RE);
  if (!dateMatch) return null;
  const date = normalizeDate(dateMatch[1]);
  if (!date) return null;

  const amounts = line.match(AMOUNT_RE);
  if (!amounts || amounts.length === 0) return null;

  // First currency-like token after the date is treated as the txn amount;
  // trailing tokens are usually running balances.
  const rest = line.slice(dateMatch[0].length);
  const restAmounts = rest.match(AMOUNT_RE);
  if (!restAmounts || restAmounts.length === 0) return null;
  const amount = Math.abs(toNumber(restAmounts[0]));
  if (!amount || isNaN(amount)) return null;

  // Description = text between the date and the first amount.
  const firstAmtIdx = rest.indexOf(restAmounts[0]);
  const description =
    rest.slice(0, firstAmtIdx).replace(/\s+/g, " ").trim() || "Transaction";

  // Direction: explicit Cr/Dr markers win; default to debit (spending).
  const lower = line.toLowerCase();
  const isCredit =
    /\bcr\b|credit|deposit|received|refund|salary|interest/.test(lower) &&
    !/\bdr\b|debit/.test(lower);

  return {
    date,
    description,
    amount,
    type: isCredit ? "credit" : "debit",
    category: categorize(description),
  };
}

/** Parse a PDF File into normalized transactions (best effort). */
export async function parsePDF(file: File): Promise<Transaction[]> {
  let lines: string[];
  try {
    const buffer = await file.arrayBuffer();
    lines = await extractLines(buffer);
  } catch {
    throw new Error(
      "Couldn't read this PDF. If it's a scanned image or password-protected, try exporting a CSV instead."
    );
  }

  const txns = lines
    .map(lineToTransaction)
    .filter((t): t is Transaction => t !== null)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (txns.length === 0) {
    throw new EmptyStatementError(
      "Couldn't find transactions in this PDF — bank layouts vary a lot. A CSV export works best."
    );
  }

  return txns;
}
