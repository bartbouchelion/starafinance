/** Format a number as whole-dollar USD, e.g. 4200 -> "$4,200". */
export function money(n: number): string {
  return "$" + Math.round(n).toLocaleString("en-US");
}
