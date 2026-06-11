/** Thin progress bar. `value` is a percentage (0–100). `tone` sets the fill color. */
export function ProgressBar({
  value,
  className = "",
  tone = "accent",
}: {
  value: number;
  className?: string;
  tone?: "accent" | "red";
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-[#23262b] ${className}`}>
      <div
        className={`h-full rounded-full ${
          tone === "red" ? "bg-grad-red" : "bg-grad-accent"
        }`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
