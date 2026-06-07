/**
 * Percentile estimates from real, published distributions.
 * - Net worth: U.S. Federal Reserve Survey of Consumer Finances (SCF) 2022, by age.
 * - Credit:    national FICO score distribution (50-point bands).
 * Values between published points are linearly interpolated. These are estimates
 * for general information, not exact figures.
 */

type Point = [x: number, y: number]; // sorted by x ascending

function interp(points: Point[], x: number): number {
  const first = points[0];
  const last = points[points.length - 1];
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    if (x <= x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  return last[1];
}

const clampPct = (p: number) => Math.max(1, Math.min(99, Math.round(p)));

// [net worth, percentile] per age bracket (SCF 2022 medians anchor the 50th).
const NET_WORTH: Record<string, Point[]> = {
  "<35": [[-200000, 1], [-5000, 10], [3500, 25], [39000, 50], [135000, 75], [310000, 90], [470000, 95], [1100000, 99]],
  "35-44": [[-200000, 1], [0, 10], [20000, 25], [135600, 50], [380000, 75], [800000, 90], [1200000, 95], [3000000, 99]],
  "45-54": [[-150000, 1], [1000, 10], [45000, 25], [247200, 50], [640000, 75], [1300000, 90], [2000000, 95], [5000000, 99]],
  "55-64": [[-150000, 1], [3000, 10], [62000, 25], [364500, 50], [950000, 75], [1900000, 90], [3000000, 95], [7000000, 99]],
  "65-74": [[-100000, 1], [8000, 10], [90000, 25], [409900, 50], [1050000, 75], [2100000, 90], [3200000, 95], [8000000, 99]],
  "75+": [[-100000, 1], [12000, 10], [100000, 25], [335600, 50], [830000, 75], [1600000, 90], [2500000, 95], [6000000, 99]],
};

export function ageBracket(age: number): string {
  if (age < 35) return "<35";
  if (age < 45) return "35-44";
  if (age < 55) return "45-54";
  if (age < 65) return "55-64";
  if (age < 75) return "65-74";
  return "75+";
}

/** Percentile (1–99) of a net worth for the person's age group. */
export function netWorthPercentile(netWorth: number, age: number): number {
  return clampPct(interp(NET_WORTH[ageBracket(age)], netWorth));
}

// National FICO distribution: [score, cumulative % at or below].
const FICO: Point[] = [
  [300, 0], [500, 2], [550, 8], [600, 16], [650, 26], [700, 39], [750, 56], [800, 77], [850, 100],
];

/** Percentile (1–99) of a FICO credit score nationally. */
export function creditScorePercentile(score: number): number {
  return clampPct(interp(FICO, Math.max(300, Math.min(850, score))));
}

/** Approximate average FICO score by age group (for context). */
export function avgCreditScoreForAge(age: number): number {
  if (age < 27) return 680;
  if (age < 43) return 690;
  if (age < 59) return 709;
  if (age < 78) return 745;
  return 760;
}

export function ordinal(n: number): string {
  const v = n % 100;
  const suffix = v >= 11 && v <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th";
  return `${n}${suffix}`;
}

/** Always-encouraging message, tuned to the percentile tier. */
export function encouragement(pct: number): string {
  if (pct >= 90) return `Phenomenal — you're in the top ${100 - pct}%. That's elite company. Keep doing exactly what you're doing. 🌟`;
  if (pct >= 75) return "Seriously strong — you're ahead of most people, and that kind of momentum compounds. 💪";
  if (pct >= 50) return "Nicely done — you're above the middle of the pack and on solid footing to build from.";
  if (pct >= 25) return "You're on your way, and showing up is half the battle. Small, steady moves climb this number fast.";
  return "Everyone starts somewhere — and checking in is exactly the right first step. From here, it only goes up. 🌱";
}
