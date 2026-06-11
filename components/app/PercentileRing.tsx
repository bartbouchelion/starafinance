const TONES = {
  green: { from: "#86efac", to: "#15803d", text: "#86efac" },
  yellow: { from: "#fde047", to: "#a16207", text: "#fde047" },
  red: { from: "#fca5a5", to: "#b91c1c", text: "#fca5a5" },
} as const;

/** Circular gauge for a percentile: ≥75 green, ≥25 yellow, <25 red (light→dark). */
export function PercentileRing({ percentile }: { percentile: number }) {
  const tone: keyof typeof TONES = percentile >= 75 ? "green" : percentile >= 25 ? "yellow" : "red";
  const t = TONES[tone];
  const pct = Math.min(100, Math.max(0, percentile));
  const r = 64;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  return (
    <div className="relative h-[190px] w-[190px]">
      <svg viewBox="0 0 190 190" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id={`pctring-${tone}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={t.from} />
            <stop offset="100%" stopColor={t.to} />
          </linearGradient>
        </defs>
        <circle cx="95" cy="95" r={r} fill="none" stroke="#23262b" strokeWidth="14" />
        <circle
          cx="95"
          cy="95"
          r={r}
          fill="none"
          stroke={`url(#pctring-${tone})`}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div
          className="num text-[44px] font-semibold leading-none"
          style={{
            backgroundImage: `linear-gradient(135deg, ${t.from}, ${t.to})`,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          {percentile}
        </div>
        <div className="mt-1.5 text-[12px] text-muted">percentile</div>
      </div>
    </div>
  );
}
