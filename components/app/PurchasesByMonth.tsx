import { Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { money, money2 } from "@/lib/format";
import { merchantEmoji } from "@/lib/merchantEmoji";

export type ShowcaseTxn = {
  id: string;
  description: string;
  amount: number;
  logged_at: string;
  type?: string | null;
  category?: string | null;
};

function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function fmtDay(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const isCredit = (t: ShowcaseTxn) => t.type === "credit";

/** Groups purchases into month sections, each with a green-gradient net total. */
export function PurchasesByMonth({
  transactions,
  onDelete,
}: {
  transactions: ShowcaseTxn[];
  onDelete?: (id: string) => void;
}) {
  if (!transactions.length) {
    return (
      <Card className="mt-4">
        <p className="py-6 text-center text-[14px] text-muted">
          No purchases yet — upload a CSV or PDF above and they’ll show up here, grouped by month.
        </p>
      </Card>
    );
  }

  const groups = new Map<string, ShowcaseTxn[]>();
  for (const t of transactions) {
    const key = (t.logged_at || "").slice(0, 7); // "YYYY-MM"
    if (!key) continue;
    const list = groups.get(key);
    if (list) list.push(t);
    else groups.set(key, [t]);
  }

  const months = Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));

  return (
    <div className="mt-4 flex flex-col gap-4">
      {months.map(([key, list]) => {
        const rows = [...list].sort((a, b) => (b.logged_at || "").localeCompare(a.logged_at || ""));
        const total = rows.reduce(
          (s, t) => s + (isCredit(t) ? -Number(t.amount) : Number(t.amount)),
          0,
        );
        return (
          <Card key={key}>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h3 className="text-[16px] font-semibold text-text">{monthLabel(key)}</h3>
              <span className="num text-gradient text-[20px] font-semibold">{money(total)}</span>
            </div>
            <div className="flex flex-col">
              {rows.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-3 border-b border-border py-2 text-[14px] last:border-0"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="text-[16px] leading-none" aria-hidden>
                      {isCredit(t) ? "↩️" : merchantEmoji(t.description, t.category)}
                    </span>
                    <span className="truncate text-[#cdd3dd]">{t.description}</span>
                    <span className="shrink-0 text-[12px] text-muted">{fmtDay(t.logged_at)}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`num ${isCredit(t) ? "text-accent" : "text-muted"}`}>
                      {isCredit(t) ? "+" : ""}
                      {money2(Number(t.amount))}
                    </span>
                    {onDelete ? (
                      <button
                        type="button"
                        onClick={() => onDelete(t.id)}
                        aria-label={`Delete ${t.description}`}
                        className="text-muted transition-colors hover:text-red-400"
                      >
                        <Trash2 size={15} />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
