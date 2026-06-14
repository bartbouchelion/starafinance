/**
 * Bank-export parsing + normalization for the spending analyzer.
 *
 * Banks don't agree on column names or how they encode a "spend", so we parse
 * the CSV with Papa Parse, detect the relevant columns by header, then normalize
 * every row into one internal {@link NormalizedTxn} shape before it ever reaches
 * the UI or Claude. The same cleaning helpers are reused for PDF extraction
 * (see app/api/spending/parse-pdf/route.ts).
 */
import Papa from "papaparse";

export type NormalizedTxn = {
  date: string; // ISO "2026-06-11"
  merchant: string; // cleaned, title-cased
  amount: number; // always positive — a $14.50 spend is 14.5
  type: "debit" | "credit"; // debit = money out, credit = money in / refund
  category?: string; // bank's own label, when the export has one
  raw: string; // original description, kept for debugging
};

export type ParseResult =
  | { ok: true; transactions: NormalizedTxn[]; startDate: string; endDate: string; skipped: number }
  | { ok: false; error: string };

/** Descriptions that are account mechanics, not purchases — never sent to Claude. */
const EXCLUDE =
  /\b(transfers?|zelle\s+to|ach\s+credit|direct\s+dep|autopay|online\s+payment|payment\s*-?\s*thank\s+you|atm\s+(cash\s+)?withdrawal|card\s+payment|mobile\s+payment|e-?payment|bill\s*pay|venmo\s+payment)\b/i;

export function isExcluded(raw: string): boolean {
  return EXCLUDE.test(raw);
}

/**
 * A credit we keep because it offsets spending (a return/refund/reversal),
 * as opposed to income or rewards. Lets the analyzer net it against spend.
 */
const REFUND = /\b(refunds?|returns?|returned|reversals?|reversed|chargebacks?|price\s*adj(ustment)?s?|merchandise\s+credit)\b/i;

export function isRefund(raw: string): boolean {
  return REFUND.test(raw);
}

/** Parse "$1,234.50", "(12.34)" (accounting negative) or "-5.40" into a number. */
function num(v: unknown): number {
  if (v == null) return NaN;
  let s = String(v).trim();
  if (!s) return NaN;
  let neg = false;
  if (/^\(.*\)$/.test(s)) {
    neg = true;
    s = s.slice(1, -1);
  }
  s = s.replace(/[$,\s]/g, "");
  const n = parseFloat(s);
  if (!Number.isFinite(n)) return NaN;
  return neg ? -n : n;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Normalize MM/DD/YYYY, M/D/YY, YYYY-MM-DD, etc. into an ISO date, or null. */
export function normalizeDate(input: string): string | null {
  const s = (input ?? "").trim();
  if (!s) return null;
  const pad = (x: string) => x.padStart(2, "0");

  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;

  m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/); // US MM/DD/YYYY
  if (m) {
    let yr = m[3];
    if (yr.length === 2) yr = (Number(yr) >= 70 ? "19" : "20") + yr;
    return `${yr}-${pad(m[1])}-${pad(m[2])}`;
  }

  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .replace(/\b([a-z])([a-z0-9'&.-]*)/g, (_, a: string, b: string) => a.toUpperCase() + b);
}

/**
 * Turn a noisy bank description into a clean merchant name.
 *   "CHIPOTLE 0392 CHICAGO IL" -> "Chipotle"
 *   "UBER *EATS"               -> "Uber Eats"
 *   "SQ *JOES COFFEE"          -> "Joe's Coffee" (close enough -> "Joes Coffee")
 * Best-effort: if stripping leaves nothing meaningful, the original is kept.
 */
export function cleanMerchant(raw: string): string {
  const original = (raw ?? "").trim().replace(/\s+/g, " ");
  if (!original) return "Purchase";
  const upper = original.toUpperCase();

  // Well-known merchants whose descriptors are pure noise.
  if (/AMZN|AMAZON/.test(upper)) return /PRIME/.test(upper) ? "Amazon Prime" : "Amazon";
  if (/\bUBER\b/.test(upper)) return /EATS/.test(upper) ? "Uber Eats" : "Uber";
  if (/\bLYFT\b/.test(upper)) return "Lyft";
  if (/DOORDASH|\bDD\s*\*/.test(upper)) return "DoorDash";
  if (/GRUBHUB/.test(upper)) return "Grubhub";

  let s = original
    // Payment-processor prefixes: Square, Toast, PayPal, etc.
    .replace(/^(sq|tst|pp|paypal|in|cke|wm\s?supercenter)\s?\*\s?/i, "")
    // "*EATS"/"*TRIP"/"*RIDES" style suffixes
    .replace(/\s*\*(trip|eats|rides|pool)\b/gi, " ")
    // store / reference numbers
    .replace(/\s+#?\d{3,}\b/g, " ")
    // a trailing "<city> <city?> <STATE>" location cluster (states strongly
    // signal a location tail in US card descriptions)
    .replace(/\s+[A-Za-z.]+(?:\s+[A-Za-z.]+)?\s+[A-Z]{2}(\s+\d{5}(-\d{4})?)?\s*$/, "")
    // leftover trailing zip / phone
    .replace(/\s+\d{5}(-\d{4})?\s*$/, "")
    .replace(/\s+\d{3}-\d{3}-\d{4}\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!s) s = original; // never strip down to nothing
  return titleCase(s);
}

/** Find the original header whose normalized form matches one of `cands`. */
function findCol(fields: string[], cands: string[]): string | undefined {
  const norm = (h: string) => h.toLowerCase().trim();
  return (
    fields.find((f) => cands.includes(norm(f))) ??
    fields.find((f) => cands.some((c) => norm(f).includes(c)))
  );
}

const EMPTY_FILE = "No transactions found in this file. Try a different date range.";
const UNREADABLE = "We couldn't read this file. Try exporting as CSV from your bank's website.";

/** Parse a bank CSV export into normalized purchase transactions. */
export function parseCsv(text: string): ParseResult {
  const res = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(), // Chase headers can have leading spaces
  });
  const rows = res.data;
  const fields = res.meta.fields ?? [];
  if (!fields.length || !rows.length) return { ok: false, error: EMPTY_FILE };

  const dateCol = findCol(fields, [
    "transaction date",
    "trans date",
    "date",
    "posted date",
    "post date",
    "posting date",
  ]);
  const descCol = findCol(fields, ["description", "payee", "merchant", "name", "memo"]);
  const catCol = findCol(fields, ["category"]);
  const typeCol = findCol(fields, ["type"]);
  // Some banks split spend/income into two columns (Wells Fargo, Capital One,
  // Citi); others use one signed Amount (Chase, BofA). Detect both.
  const debitCol = findCol(fields, ["debit", "withdrawal", "withdrawals", "amount debit"]);
  const creditCol = findCol(fields, ["credit", "deposit", "deposits", "amount credit"]);
  const amountCol = findCol(fields, ["amount", "amt"]);

  if (!dateCol || (!amountCol && !debitCol && !creditCol)) {
    return { ok: false, error: UNREADABLE };
  }

  const out: NormalizedTxn[] = [];
  let skipped = 0;

  for (const row of rows) {
    const date = normalizeDate(row[dateCol] ?? "");
    if (!date) continue;

    let amount = NaN;
    let type: "debit" | "credit";
    if (debitCol || creditCol) {
      const d = debitCol ? num(row[debitCol]) : NaN;
      const c = creditCol ? num(row[creditCol]) : NaN;
      if (Number.isFinite(d) && d !== 0) {
        type = "debit";
        amount = Math.abs(d);
      } else if (Number.isFinite(c) && c !== 0) {
        type = "credit";
        amount = Math.abs(c);
      } else continue; // blank / zero row
    } else {
      const v = num(row[amountCol as string]);
      if (!Number.isFinite(v) || v === 0) continue;
      type = v < 0 ? "debit" : "credit"; // negative = money out (Chase/BofA/Citi)
      amount = Math.abs(v);
    }

    const rawDesc = (descCol ? row[descCol] : "") ?? "";
    const chaseType = typeCol ? String(row[typeCol] ?? "").toLowerCase() : "";

    // Drop account mechanics outright (transfers/payments/ATM).
    if (isExcluded(rawDesc) || chaseType === "payment") {
      skipped++;
      continue;
    }
    // Keep purchases (debits) and refunds; drop other credits (income, rewards)
    // so the analyzer can net refunds against spend without counting income.
    if (type === "credit" && chaseType !== "return" && !isRefund(rawDesc)) {
      skipped++;
      continue;
    }

    out.push({
      date,
      merchant: cleanMerchant(rawDesc),
      amount: round2(amount),
      type,
      category: catCol ? row[catCol] || undefined : undefined,
      raw: rawDesc.trim(),
    });
  }

  if (!out.length && !skipped) return { ok: false, error: EMPTY_FILE };
  out.sort((a, b) => a.date.localeCompare(b.date));
  return {
    ok: true,
    transactions: out,
    startDate: out[0]?.date ?? "",
    endDate: out[out.length - 1]?.date ?? "",
    skipped,
  };
}

/**
 * Normalize the JSON array Claude returns from a PDF statement into the same
 * shape and filtering as the CSV path.
 */
export function normalizeExtracted(items: unknown): ParseResult {
  if (!Array.isArray(items)) return { ok: false, error: UNREADABLE };
  const out: NormalizedTxn[] = [];
  let skipped = 0;

  for (const it of items as Array<Record<string, unknown>>) {
    if (!it || typeof it !== "object") continue;
    const date = normalizeDate(String(it.date ?? ""));
    if (!date) continue;
    const amount = Math.abs(num(it.amount));
    if (!Number.isFinite(amount) || amount === 0) continue;
    const type = it.type === "credit" ? "credit" : "debit";
    const rawDesc = String(it.merchant ?? it.description ?? "").trim();
    if (isExcluded(rawDesc)) {
      skipped++;
      continue;
    }
    if (type === "credit" && !isRefund(rawDesc)) {
      skipped++;
      continue;
    }
    out.push({
      date,
      merchant: cleanMerchant(rawDesc),
      amount: round2(amount),
      type,
      category: it.category ? String(it.category) : undefined,
      raw: rawDesc,
    });
  }

  if (!out.length && !skipped) return { ok: false, error: EMPTY_FILE };
  out.sort((a, b) => a.date.localeCompare(b.date));
  return {
    ok: true,
    transactions: out,
    startDate: out[0]?.date ?? "",
    endDate: out[out.length - 1]?.date ?? "",
    skipped,
  };
}
