import { Card } from "@/components/ui/Card";
import { formatCurrency, formatDelta, type Summary } from "@/lib/networth";

function StatCard({
  label,
  value,
  valueClass,
  delta,
  positiveIsGood,
  hasPrevious,
}: {
  label: string;
  value: string;
  valueClass: string;
  delta: number;
  positiveIsGood: boolean;
  hasPrevious: boolean;
}) {
  const good = delta === 0 ? null : delta > 0 === positiveIsGood;
  const deltaClass = good == null ? "text-muted" : good ? "text-accent-light" : "text-red-400";
  return (
    <Card>
      <div className="text-[13px] text-muted">{label}</div>
      <div className={`num mt-1 inline-block text-[26px] font-semibold ${valueClass}`}>{value}</div>
      {hasPrevious ? (
        <div className={`mt-1 text-[12.5px] ${deltaClass}`}>{formatDelta(delta)} since last update</div>
      ) : (
        <div className="mt-1 text-[12.5px] text-muted">Your first snapshot</div>
      )}
    </Card>
  );
}

/** Three summary cards: Total Assets (green), Total Debt (red), Net Worth (purple). */
export function StatCards({ summary }: { summary: Summary }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard
        label="Total assets"
        value={formatCurrency(summary.assets)}
        valueClass="text-gradient"
        delta={summary.assetsDelta}
        positiveIsGood
        hasPrevious={summary.hasPrevious}
      />
      <StatCard
        label="Total debt"
        value={formatCurrency(summary.debt)}
        valueClass="text-gradient-red"
        delta={summary.debtDelta}
        positiveIsGood={false}
        hasPrevious={summary.hasPrevious}
      />
      <StatCard
        label="Net worth"
        value={formatCurrency(summary.netWorth)}
        valueClass="text-gradient-purple"
        delta={summary.netWorthDelta}
        positiveIsGood
        hasPrevious={summary.hasPrevious}
      />
    </div>
  );
}
