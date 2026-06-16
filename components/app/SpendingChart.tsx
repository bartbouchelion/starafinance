import { Card } from "@/components/ui/Card";
import { money } from "@/lib/format";

export type MonthSpend = { label: string; total: number; isCurrent: boolean };

/** 6-month spending bar graph + a month-over-month comparison line. */
export function SpendingChart({ data }: { data: MonthSpend[] }) {
  const max = Math.max(1, ...data.map((d) => d.total));
  const cur = data[data.length - 1]?.total ?? 0;
  const prev = data[data.length - 2]?.total ?? 0;
  const diff = cur - prev;
  const hasHistory = data.slice(0, -1).some((d) => d.total > 0);

  return (
    <Card className="mt-4">
      <h2 className="text-[17px]">Spending — last 6 months</h2>
      <p className="mb-5 mt-1 text-[13.5px] text-muted">
        {hasHistory ? (
          diff === 0 ? (
            "You've spent about the same as last month."
          ) : (
            <>
              You&apos;ve spent{" "}
              <span
                className={`inline-block font-semibold ${diff > 0 ? "text-gradient-red" : "text-gradient"}`}
              >
                {money(Math.abs(diff))} {diff > 0 ? "more" : "less"}
              </span>{" "}
              than last month.
            </>
          )
        ) : (
          "Log purchases in Spending to see your month-over-month trend."
        )}
      </p>

      <div className="flex h-[170px] items-end gap-2 sm:gap-3">
        {data.map((d) => {
          const h = d.total > 0 ? Math.max((d.total / max) * 88, 6) : 0;
          return (
            <div
              key={d.label}
              className="flex h-full flex-1 flex-col items-center justify-end gap-1"
              title={`${d.label}: ${money(d.total)}`}
            >
              {d.total > 0 ? (
                <div
                  className={`num text-[10.5px] leading-none ${
                    d.isCurrent ? "text-text" : "text-muted"
                  }`}
                >
                  {money(d.total)}
                </div>
              ) : null}
              <div
                className={`w-full rounded-t-[6px] transition-all ${
                  d.isCurrent ? "bg-grad-accent" : "bg-accent/25"
                }`}
                style={{ height: `${h}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3">
        {data.map((d) => (
          <div
            key={d.label}
            className={`flex-1 text-center text-[12px] ${
              d.isCurrent ? "font-semibold text-text" : "text-muted"
            }`}
          >
            {d.label}
          </div>
        ))}
      </div>
    </Card>
  );
}
