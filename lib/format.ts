/** Format a number as whole-dollar USD, e.g. 4200 -> "$4,200", -3500 -> "-$3,500". */
export function money(n: number): string {
  const r = Math.round(n);
  return (r < 0 ? "-$" : "$") + Math.abs(r).toLocaleString("en-US");
}
