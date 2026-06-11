import { Card } from "@/components/ui/Card";
import { money } from "@/lib/format";

const TONES = {
  green: { from: "#86efac", to: "#15803d", text: "#86efac", msg: "You're spending less than you earn — nice cushion." },
  yellow: { from: "#fde047", to: "#a16207", text: "#fde047", msg: "You're spending right at what you earn." },
  red: { from: "#fca5a5", to: "#b91c1c", text: "#fca5a5", msg: "You're spending more than you earn this month." },
} as const;

/**
 * Circular gauge: how much of monthly income is spent.
 * Green under income, yellow at income, red over — each a light→dark gradient.
 */
export function SpendRing({ income, expenses }: { income: number; expenses: number }) {
  const tone: keyof typeof TONES =
    income <= 0 ? (expenses > 0 ? "red" : "green") : expenses < income ? "green" : expenses > income ? "red" : "yellow";
  const t = TONES[tone];

  const ratio = income > 0 ? expenses / income : expenses > 0 ? 1 : 0;
  const pctLabel = Math.round(ratio * 100);
  const r = 54;
  const circ = 2 * Math.PI * r;
  const offset = circ - Math.min(ratio, 1) * circ;

  return (
    <Card className="mt-4">
      <h2 className="text-[17px]">Spent vs. income</h2>
      <p className="mb-4 mt-1 text-[13.5px] text-muted">
        How much of your monthly income is going out.
      </p>

      <div className="flex flex-wrap items-center gap-6">
        <div className="relative h-[150px] w-[150px] shrink-0">
          <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
            <defs>
              <linearGradient id={`spendring-${tone}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={t.from} />
                <stop offset="100%" stopColor={t.to} />
              </linearGradient>
            </defs>
            <circle cx="75" cy="75" r={r} fill="none" stroke="#23262b" strokeWidth="13" />
            <circle
              cx="75"
              cy="75"
              r={r}
              fill="none"
              stroke={`url(#spendring-${tone})`}
              strokeWidth="13"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={offset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="num text-[26px] font-semibold" style={{ backgroundImage: `linear-gradient(135deg, ${t.from}, ${t.to})`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
              {pctLabel}%
            </div>
            <div className="text-[11px] text-muted">of income spent</div>
          </div>
        </div>

        <div className="text-[14px] leading-relaxed">
          <div className="text-muted">
            <span className="num font-semibold text-text">{money(expenses)}</span> spent
          </div>
          <div className="text-muted">
            <span className="num font-semibold text-text">{money(income)}</span> income
          </div>
          <p className="mt-2.5 max-w-[28ch] text-[13.5px] font-medium" style={{ backgroundImage: `linear-gradient(135deg, ${t.from}, ${t.to})`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
            {t.msg}
          </p>
        </div>
      </div>
    </Card>
  );
}
