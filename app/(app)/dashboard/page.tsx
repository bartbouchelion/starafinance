import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, MessageSquare, Target, PieChart, CreditCard } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Reveal } from "@/components/Reveal";
import { PageTitle } from "@/components/app/PageTitle";
import { SpendingChart } from "@/components/app/SpendingChart";
import { SpendRing } from "@/components/app/SpendRing";
import { createClient } from "@/lib/supabase/server";
import { money } from "@/lib/format";

// `limit` = the max healthy share of income (%) before the category is flagged.
const CATEGORIES = [
  { key: "housing", label: "Housing", limit: 30 },
  { key: "food", label: "Food", limit: 15 },
  { key: "transport", label: "Transport", limit: 15 },
  { key: "entertainment", label: "Entertainment", limit: 10 },
  { key: "other", label: "Other", limit: 30 },
] as const;

const quickLinks = [
  { label: "Ask the coach", href: "/chat", Icon: MessageSquare },
  { label: "Review goals", href: "/goals", Icon: Target },
  { label: "Analyze spending", href: "/spending", Icon: PieChart },
  { label: "Plan debt payoff", href: "/debt", Icon: CreditCard },
];

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  // Spending history window: first day of the month, 5 months back.
  const now = new Date();
  const windowStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [{ data: profile }, { data: budgets }, { data: goals }, { data: txns }] =
    await Promise.all([
      supabase.from("profiles").select("monthly_income").eq("user_id", user.id).single(),
      supabase
        .from("budgets")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1),
      supabase
        .from("goals")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("transactions")
        .select("amount, logged_at")
        .eq("user_id", user.id)
        .gte("logged_at", windowStart.toISOString()),
    ]);

  const budget = budgets?.[0];
  const income = Number(profile?.monthly_income ?? 0);
  const expenses = budget
    ? CATEGORIES.reduce((sum, c) => sum + Number(budget[c.key] ?? 0), 0)
    : 0;
  const left = income - expenses;

  // Aggregate logged purchases into the last 6 calendar months.
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return {
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString("en-US", { month: "short" }),
    };
  });
  const sums = new Map<string, number>();
  for (const t of txns ?? []) {
    const d = new Date(t.logged_at);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    sums.set(key, (sums.get(key) ?? 0) + Number(t.amount));
  }
  const chartData = months.map((m, i) => ({
    label: m.label,
    total: sums.get(m.key) ?? 0,
    isCurrent: i === months.length - 1,
  }));

  return (
    <div className="mx-auto max-w-[1000px]">
      <PageTitle title="Dashboard 📊" subtitle="Here's where your money stands this month." />

      <Reveal>
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Monthly income" value={money(income)} />
          <Stat label="Expenses" value={money(expenses)} />
          <Stat
          label="Left over"
          value={money(left)}
          highlight={left > 0}
          zero={left === 0}
          negative={left < 0}
        />
        </div>
      </Reveal>

      <Reveal delay={80}>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[17px]">This month&apos;s budget</h2>
              <Link href="/onboarding" className="text-[13px] text-accent-light hover:underline">
                Edit
              </Link>
            </div>
            {budget ? (
              CATEGORIES.map((c) => (
                <BudgetRow
                  key={c.key}
                  label={c.label}
                  amount={Number(budget[c.key] ?? 0)}
                  income={income || 1}
                  threshold={c.limit}
                />
              ))
            ) : (
              <EmptyHint href="/onboarding" label="Set up your budget" />
            )}
          </Card>

          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[17px]">Goals</h2>
              <Link href="/goals" className="text-[13px] text-accent-light hover:underline">
                View all
              </Link>
            </div>
            {goals && goals.length ? (
              <div className="flex flex-col gap-4">
                {goals.slice(0, 3).map((g) => {
                  const target = Number(g.target_amount);
                  const saved = Number(g.saved_amount);
                  return (
                    <div key={g.id}>
                      <div className="mb-1.5 flex justify-between text-[14px]">
                        <span>{g.name}</span>
                        <span className="num text-muted">
                          {money(saved)} / {money(target)}
                        </span>
                      </div>
                      <ProgressBar value={target > 0 ? (saved / target) * 100 : 0} />
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyHint href="/goals" label="Add your first goal" />
            )}
          </Card>
        </div>
      </Reveal>

      <Reveal delay={120}>
        <Card className="mt-4 border-accent/30">
          <div className="mb-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-accent">
            Weekly tip
          </div>
          <p className="text-[15px] leading-relaxed text-[#d4dae3]">
            {left > 0
              ? `You have ${money(left)} unspent this month. Sending even half of it to your top goal speeds up your timeline.`
              : "Your budget is fully allocated. Ask the coach where you could trim to free up savings."}
          </p>
        </Card>
      </Reveal>

      <Reveal delay={160}>
        <SpendingChart data={chartData} />
      </Reveal>

      <Reveal delay={180}>
        <SpendRing income={income} expenses={expenses} />
      </Reveal>

      <Reveal delay={200}>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map(({ label, href, Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-center justify-between rounded-card border border-border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-[#2f3a31]"
            >
              <span className="flex items-center gap-3 text-[14.5px]">
                <Icon size={18} className="text-accent-light" />
                {label}
              </span>
              <ArrowRight
                size={16}
                className="text-muted transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          ))}
        </div>
      </Reveal>
    </div>
  );
}

function Stat({
  label,
  value,
  highlight = false,
  negative = false,
  zero = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  negative?: boolean;
  zero?: boolean;
}) {
  const border = negative
    ? "border-red-500/45"
    : zero
      ? "border-yellow-500/45"
      : highlight
        ? "border-accent/30"
        : "border-border";
  const valueColor = negative
    ? "text-gradient-red"
    : zero
      ? "text-gradient-yellow"
      : highlight
        ? "text-gradient"
        : "";
  return (
    <div className={`rounded-card border bg-surface p-5 ${border}`}>
      <div className="text-[13px] text-muted">{label}</div>
      <div className={`num mt-1 text-[28px] font-semibold ${valueColor}`}>{value}</div>
    </div>
  );
}

function BudgetRow({
  label,
  amount,
  income,
  threshold,
}: {
  label: string;
  amount: number;
  income: number;
  threshold: number;
}) {
  // Each category as a share of monthly income (matches the bar below).
  const pct = income > 0 ? Math.round((amount / income) * 100) : 0;
  const high = pct > threshold;
  return (
    <div className="mb-3 last:mb-0">
      <div className="mb-1.5 flex items-start justify-between gap-3 text-[14px]">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#cdd3dd]">
          {label}
          <span
            className={`text-[12px] font-semibold ${
              high ? "text-gradient-red" : "text-gradient"
            }`}
          >
            {pct}%
          </span>
          {high && (
            <span className="flex items-center gap-1.5 text-[12px]">
              <span aria-hidden>🚩</span>
              <span className="text-gradient-red font-medium">
                This is high, it should be less of your income
              </span>
            </span>
          )}
        </span>
        <span className="num shrink-0 font-semibold">{money(amount)}</span>
      </div>
      <ProgressBar
        value={(amount / income) * 100}
        tone={high ? "red" : "accent"}
      />
    </div>
  );
}

function EmptyHint({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-1.5 text-[14px] text-accent-light hover:underline"
    >
      {label} <ArrowRight size={15} />
    </Link>
  );
}
