"use client";

import { useState } from "react";
import type { FormEvent, InputHTMLAttributes } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Check } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { AiDisclaimer } from "@/components/Disclaimer";
import { createClient } from "@/lib/supabase/client";
import { money } from "@/lib/format";

type Debt = {
  id: string;
  name: string;
  balance: number;
  interest_rate: number;
  min_payment: number;
  starting_balance?: number | null;
};
type Method = "avalanche" | "snowball";

export function DebtPlanner({ initialDebts }: { initialDebts: Debt[] }) {
  const router = useRouter();
  const [method, setMethod] = useState<Method>("avalanche");
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState("");

  const debts = initialDebts.map((d) => {
    const balance = Number(d.balance);
    const startingRaw = Number(d.starting_balance ?? d.balance);
    return {
      ...d,
      balance,
      interest_rate: Number(d.interest_rate),
      min_payment: Number(d.min_payment),
      starting: startingRaw > 0 ? startingRaw : balance,
    };
  });

  // Paid-off debts sort to the bottom; the rest by the chosen strategy.
  const ordered = [...debts].sort((a, b) => {
    const ap = a.balance <= 0;
    const bp = b.balance <= 0;
    if (ap !== bp) return ap ? 1 : -1;
    return method === "avalanche" ? b.interest_rate - a.interest_rate : a.balance - b.balance;
  });
  const totalBalance = debts.reduce((s, d) => s + Math.max(0, d.balance), 0);
  const totalMin = debts.reduce((s, d) => s + (d.balance > 0 ? d.min_payment : 0), 0);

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

  async function pay(id: string, balance: number, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(payAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setPayError("Enter an amount greater than 0.");
      return;
    }
    setPayBusy(true);
    setPayError("");
    const next = Math.max(0, balance - amount);
    await createClient().from("debts").update({ balance: next }).eq("id", id);
    setPayBusy(false);
    setPayingId(null);
    setPayAmount("");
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
              <div className="num mt-1 text-[26px] font-semibold">{money(totalBalance)}</div>
            </Card>
            <Card>
              <div className="text-[13px] text-muted">Minimum payments / month</div>
              <div className="num mt-1 text-[26px] font-semibold">{money(totalMin)}</div>
            </Card>
          </div>

          <div className="flex flex-col gap-3">
            {ordered.map((d, i) => {
              const paidOff = d.balance <= 0;
              const paid = Math.max(0, d.starting - d.balance);
              const progress = paidOff ? 100 : d.starting > 0 ? (paid / d.starting) * 100 : 0;
              return (
                <Card key={d.id}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-4">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold ${
                          paidOff || i === 0 ? "bg-grad-accent text-white" : "border border-border text-muted"
                        }`}
                      >
                        {paidOff ? <Check size={16} /> : i + 1}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">
                          {d.name}
                          {paidOff ? (
                            <span className="rounded-full border border-accent/25 bg-accent/[0.12] px-2.5 py-0.5 text-[12px] font-semibold text-[#86efac]">
                              🎉 Paid off!
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[13px] text-muted">
                          {d.interest_rate}% APR · min {money(d.min_payment)}/mo
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="num text-[16px] font-semibold">{money(d.balance)}</div>
                        {!paidOff && i === 0 ? (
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
                  </div>

                  <div className="mt-3">
                    <ProgressBar value={progress} />
                    <div className="mt-1.5 flex justify-between text-[12px] text-muted">
                      <span className="num">{money(paid)} paid</span>
                      <span className="num">{money(d.starting)} total</span>
                    </div>
                  </div>

                  {!paidOff ? (
                    <div className="mt-3">
                      {payingId === d.id ? (
                        <form
                          onSubmit={(e) => pay(d.id, d.balance, e)}
                          className="flex items-end gap-2"
                        >
                          <label className="flex flex-1 flex-col gap-1.5 sm:max-w-[220px]">
                            <span className="text-[12.5px] font-medium text-muted">Payment amount ($)</span>
                            <input
                              type="number"
                              min="1"
                              step="0.01"
                              value={payAmount}
                              onChange={(e) => setPayAmount(e.target.value)}
                              placeholder="100"
                              autoFocus
                              className="rounded-[10px] border border-border bg-surface-2 px-3 py-2 text-[14px] text-text outline-none placeholder:text-[#5b626d] focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
                            />
                          </label>
                          <Button type="submit" disabled={payBusy}>
                            {payBusy ? "…" : "Pay"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => {
                              setPayingId(null);
                              setPayError("");
                            }}
                          >
                            Cancel
                          </Button>
                        </form>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            setPayingId(d.id);
                            setPayAmount("");
                            setPayError("");
                          }}
                        >
                          <Plus size={14} /> Add payment
                        </Button>
                      )}
                      {payError && payingId === d.id ? (
                        <p className="mt-2 text-[13px] text-red-400">{payError}</p>
                      ) : null}
                    </div>
                  ) : null}
                </Card>
              );
            })}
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
