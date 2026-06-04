/** Thin green progress bar. `value` is a percentage (0–100). */
export function ProgressBar({
  value,
  className = "",
}: {
  value: number;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-[#23262b] ${className}`}>
      <div
        className="h-full rounded-full bg-grad-accent"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
