"use client";

import { useState } from "react";
import type { FormEvent, InputHTMLAttributes } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { AiDisclaimer } from "@/components/Disclaimer";
import { createClient } from "@/lib/supabase/client";
import { money } from "@/lib/format";

type Debt = {
  id: string;
  name: string;
  balance: number;
  interest_rate: number;
  min_payment: number;
};
type Method = "avalanche" | "snowball";

export function DebtPlanner({ initialDebts }: { initialDebts: Debt[] }) {
  const router = useRouter();
  const [method, setMethod] = useState<Method>("avalanche");
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  const debts = initialDebts.map((d) => ({
    ...d,
    balance: Number(d.balance),
    interest_rate: Number(d.interest_rate),
    min_payment: Number(d.min_payment),
  }));
  const ordered = [...debts].sort((a, b) =>
    method === "avalanche" ? b.interest_rate - a.interest_rate : a.balance - b.balance,
  );
  const totalBalance = debts.reduce((s, d) => s + d.balance, 0);
  const totalMin = debts.reduce((s, d) => s + d.min_payment, 0);

  async function addDebt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const f = new FormData(event.currentTarget);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/auth");
      return;
    }
    await supabase.from("debts").insert({
      user_id: user.id,
      name: String(f.get("name") || "").trim(),
      balance: Number(f.get("balance")) || 0,
      interest_rate: Number(f.get("rate")) || 0,
      min_payment: Number(f.get("min")) || 0,
    });
    setSaving(false);
    setAdding(false);
    router.refresh();
  }

  async function remove(id: string) {
    await createClient().from("debts").delete().eq("id", id);
    router.refresh();
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative inline-flex rounded-full border border-border bg-surface p-1">
            <span
              aria-hidden
              className={`absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-full bg-grad-accent transition-transform duration-300 ${
                method === "avalanche" ? "translate-x-0" : "translate-x-full"
              }`}
            />
            <button
              type="button"
              onClick={() => setMethod("avalanche")}
              className={`relative z-[1] rounded-full px-5 py-2 text-[13.5px] font-semibold transition-colors ${
                method === "avalanche" ? "text-white" : "text-muted"
              }`}
            >
              Avalanche
            </button>
            <button
              type="button"
              onClick={() => setMethod("snowball")}
              className={`relative z-[1] rounded-full px-5 py-2 text-[13.5px] font-semibold transition-colors ${
                method === "snowball" ? "text-white" : "text-muted"
              }`}
            >
              Snowball
            </button>
          </div>
          <p className="text-[13.5px] text-muted">
            {method === "avalanche"
              ? "Highest interest rate first — saves the most money."
              : "Smallest balance first — quick wins for momentum."}
          </p>
        </div>
        <Button type="button" onClick={() => setAdding((a) => !a)}>
          <Plus size={16} /> Add debt
        </Button>
      </div>

      {adding ? (
        <Card className="mb-4">
          <form
            onSubmit={addDebt}
            className="grid gap-3 sm:grid-cols-[1fr_120px_110px_120px_auto] sm:items-end"
          >
            <Field label="Name" name="name" placeholder="Visa" />
            <Field label="Balance ($)" name="balance" type="number" min="0" placeholder="3200" />
            <Field label="APR (%)" name="rate" type="number" min="0" step="0.01" placeholder="22.9" />
            <Field label="Min/mo ($)" name="min" type="number" min="0" placeholder="90" />
            <Button type="submit" disabled={saving}>
              {saving ? "…" : "Save"}
            </Button>
          </form>
        </Card>
      ) : null}

      {debts.length === 0 ? (
        <Card>
          <p className="text-[14px] text-muted">
            No debts added yet. Click <span className="text-text">Add debt</span> to start your payoff plan.
          </p>
        </Card>
      ) : (
        <>
          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <Card>
              <div className="text-[13px] text-muted">Total debt</div>
              <div className="num mt-1 font-display text-[26px] font-semibold">
                {money(totalBalance)}
              </div>
            </Card>
            <Card>
              <div className="text-[13px] text-muted">Minimum payments / month</div>
              <div className="num mt-1 font-display text-[26px] font-semibold">
                {money(totalMin)}
              </div>
            </Card>
          </div>

          <div className="flex flex-col gap-3">
            {ordered.map((d, i) => (
              <Card key={d.id} className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold ${
                      i === 0 ? "bg-grad-accent text-white" : "border border-border text-muted"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <div>
                    <div className="text-[15px] font-semibold">{d.name}</div>
                    <div className="text-[13px] text-muted">
                      {d.interest_rate}% APR · min {money(d.min_payment)}/mo
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="num text-[16px] font-semibold">{money(d.balance)}</div>
                    {i === 0 ? (
                      <div className="text-[12px] font-semibold text-accent-light">Pay this first</div>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(d.id)}
                    aria-label={`Remove ${d.name}`}
                    className="text-muted transition-colors hover:text-red-400"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </Card>
            ))}
          </div>

          <p className="mt-4 text-[13px] text-muted">
            Put any spare cash toward <span className="font-semibold">#1</span> while paying minimums
            on the rest. When it&apos;s gone, roll that payment into #2, and so on.
          </p>
        </>
      )}

      <AiDisclaimer className="mt-3" />
    </>
  );
}

function Field({
  label,
  ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[12.5px] font-medium text-muted">{label}</span>
      <input
        {...props}
        required
        className="rounded-[10px] border border-border bg-surface-2 px-3 py-2 text-[14px] text-text outline-none placeholder:text-[#5b626d] focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
      />
    </label>
  );
}
