/** Format a number as whole-dollar USD, e.g. 4200 -> "$4,200", -3500 -> "-$3,500". */
export function money(n: number): string {
  const r = Math.round(n);
  return (r < 0 ? "-$" : "$") + Math.abs(r).toLocaleString("en-US");
}

/** Like money() but with cents, e.g. 14.5 -> "$14.50", -3.2 -> "-$3.20". */
export function money2(n: number): string {
  return (
    (n < 0 ? "-$" : "$") +
    Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
}
