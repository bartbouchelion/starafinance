/**
 * Net Worth Tracker helpers — pure functions shared by the server page and the
 * client chart. No Supabase import here so it stays safe to bundle client-side.
 */
import { money } from "@/lib/format";

export type Snapshot = {
  id: string;
  snapshot_date: string; // ISO "YYYY-MM-DD"
  cash: number;
  investments: number;
  debt: number;
  total: number;
};

export type ChartPoint = {
  date: string; // ISO "YYYY-MM-DD"
  actual: number | null;
  projected: number | null;
};

export type TimeRange = "3M" | "6M" | "1Y" | "All";
export const TIME_RANGES: TimeRange[] = ["3M", "6M", "1Y", "All"];
const RANGE_MONTHS: Record<TimeRange, number | null> = { "3M": 3, "6M": 6, "1Y": 12, All: null };

/** Coerce a raw DB row (numerics may arrive as strings) into a Snapshot. */
export function toSnapshot(row: {
  id: string;
  snapshot_date: string;
  cash: number | string;
  investments: number | string;
  debt: number | string;
  total: number | string | null;
}): Snapshot {
  const cash = Number(row.cash) || 0;
  const investments = Number(row.investments) || 0;
  const debt = Number(row.debt) || 0;
  return {
    id: row.id,
    snapshot_date: row.snapshot_date,
    cash,
    investments,
    debt,
    total: row.total != null ? Number(row.total) : cash + investments - debt,
  };
}

// ---- formatting --------------------------------------------------------------

/** Full dollars with commas, e.g. "$12,400" (reuses the app-wide formatter). */
export const formatCurrency = money;

/** Signed delta, e.g. "+$1,200" / "-$300". */
export function formatDelta(n: number): string {
  return (n >= 0 ? "+" : "-") + money(Math.abs(n));
}

/** Compact axis label: $0, $4k, $1.2M. */
export function formatCompactUSD(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}k`;
  return `${sign}$${Math.round(abs)}`;
}

/** "Jan '25" from an ISO date. */
export function formatMonthYear(iso: string): string {
  const d = parseISO(iso);
  const month = d.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
  return `${month} '${String(d.getUTCFullYear()).slice(-2)}`;
}

/** Full readable date, "Jan 4, 2025". */
export function formatFullDate(iso: string): string {
  return parseISO(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

// ---- date utils (UTC-based to avoid timezone drift) --------------------------

function parseISO(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

function toISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addMonths(iso: string, n: number): string {
  const d = parseISO(iso);
  d.setUTCMonth(d.getUTCMonth() + n);
  return toISO(d);
}

/** Whole days between two ISO dates (b - a). */
export function daysBetween(aIso: string, bIso: string): number {
  return Math.round((parseISO(bIso).getTime() - parseISO(aIso).getTime()) / 86_400_000);
}

export function todayISO(): string {
  return toISO(new Date());
}

// ---- projection --------------------------------------------------------------

/** Least-squares fit. Returns slope/intercept for y = slope*x + intercept. */
function linearRegression(xs: number[], ys: number[]): { slope: number; intercept: number } {
  const n = xs.length;
  const meanX = xs.reduce((s, x) => s + x, 0) / n;
  const meanY = ys.reduce((s, y) => s + y, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  return { slope, intercept: meanY - slope * meanX };
}

/**
 * Project the next 12 monthly net-worth values via linear regression on past
 * totals. With <2 data points, returns a flat line at the current total.
 */
export function projectForward(snapshots: Snapshot[]): { date: string; value: number }[] {
  if (snapshots.length === 0) return [];
  const sorted = [...snapshots].sort((a, b) => a.snapshot_date.localeCompare(b.snapshot_date));
  const last = sorted[sorted.length - 1];

  let predict: (iso: string) => number;
  if (sorted.length < 2) {
    predict = () => last.total;
  } else {
    const xs = sorted.map((s) => parseISO(s.snapshot_date).getTime());
    const ys = sorted.map((s) => s.total);
    const { slope, intercept } = linearRegression(xs, ys);
    predict = (iso) => slope * parseISO(iso).getTime() + intercept;
  }

  const out: { date: string; value: number }[] = [];
  for (let i = 1; i <= 12; i++) {
    const date = addMonths(last.snapshot_date, i);
    out.push({ date, value: Math.round(predict(date)) });
  }
  return out;
}

/** The final projected value (label for the dotted line endpoint), or null. */
export function projectionEndpoint(snapshots: Snapshot[]): number | null {
  const p = projectForward(snapshots);
  return p.length ? p[p.length - 1].value : null;
}

/**
 * Build the combined dataset for the chart: historical points (filtered by the
 * selected range) carry `actual`; the last historical point + 12 projected
 * months carry `projected`, so the dotted line continues from the area.
 */
export function buildChartData(snapshots: Snapshot[], range: TimeRange): ChartPoint[] {
  if (snapshots.length === 0) return [];
  const sorted = [...snapshots].sort((a, b) => a.snapshot_date.localeCompare(b.snapshot_date));
  const lastDate = sorted[sorted.length - 1].snapshot_date;

  const months = RANGE_MONTHS[range];
  const cutoff = months == null ? null : addMonths(lastDate, -months);
  const historical = cutoff ? sorted.filter((s) => s.snapshot_date >= cutoff) : sorted;

  const points: ChartPoint[] = historical.map((s) => ({
    date: s.snapshot_date,
    actual: s.total,
    projected: null,
  }));
  // Anchor the projection to the last real point so the lines meet.
  if (points.length) points[points.length - 1].projected = historical[historical.length - 1].total;

  for (const p of projectForward(snapshots)) {
    points.push({ date: p.date, actual: null, projected: p.value });
  }
  return points;
}

// ---- summary stats -----------------------------------------------------------

export type Summary = {
  assets: number;
  debt: number;
  netWorth: number;
  assetsDelta: number;
  debtDelta: number;
  netWorthDelta: number;
  hasPrevious: boolean;
};

/** Latest totals + deltas vs. the previous snapshot. */
export function summarize(snapshots: Snapshot[]): Summary | null {
  if (snapshots.length === 0) return null;
  const sorted = [...snapshots].sort((a, b) => a.snapshot_date.localeCompare(b.snapshot_date));
  const latest = sorted[sorted.length - 1];
  const prev = sorted.length > 1 ? sorted[sorted.length - 2] : null;
  const assets = latest.cash + latest.investments;
  return {
    assets,
    debt: latest.debt,
    netWorth: latest.total,
    assetsDelta: prev ? assets - (prev.cash + prev.investments) : 0,
    debtDelta: prev ? latest.debt - prev.debt : 0,
    netWorthDelta: prev ? latest.total - prev.total : 0,
    hasPrevious: prev != null,
  };
}
