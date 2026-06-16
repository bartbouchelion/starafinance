"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { InputHTMLAttributes } from "react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { todayISO } from "@/lib/networth";

const STEPS = ["Income", "Expenses", "Goal", "Net worth"];

type Form = {
  income: string;
  housing: string;
  food: string;
  transport: string;
  entertainment: string;
  other: string;
  goalName: string;
  goalTarget: string;
  cash: string;
  investments: string;
  debt: string;
};

const EMPTY: Form = {
  income: "",
  housing: "",
  food: "",
  transport: "",
  entertainment: "",
  other: "",
  goalName: "",
  goalTarget: "",
  cash: "",
  investments: "",
  debt: "",
};

const num = (s: string) => {
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
};

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const isLast = step === STEPS.length - 1;

  function set<K extends keyof Form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function finish(includeNetWorth = true) {
    setSaving(true);
    setError("");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/auth");
      return;
    }

    const { error: e1 } = await supabase
      .from("profiles")
      .update({ monthly_income: form.income ? num(form.income) : null })
      .eq("user_id", user.id);

    const { error: e2 } = await supabase.from("budgets").insert({
      user_id: user.id,
      housing: num(form.housing),
      food: num(form.food),
      transport: num(form.transport),
      entertainment: num(form.entertainment),
      other: num(form.other),
    });

    let e3 = null;
    if (form.goalName.trim()) {
      ({ error: e3 } = await supabase.from("goals").insert({
        user_id: user.id,
        name: form.goalName.trim(),
        target_amount: num(form.goalTarget),
      }));
    }

    // First net-worth snapshot — optional and skippable, so never block on it.
    if (includeNetWorth && (form.cash || form.investments || form.debt)) {
      await supabase.from("net_worth_snapshots").insert({
        user_id: user.id,
        snapshot_date: todayISO(),
        cash: num(form.cash),
        investments: num(form.investments),
        debt: num(form.debt),
      });
    }

    const err = e1 || e2 || e3;
    if (err) {
      setError(err.message);
      setSaving(false);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  function next() {
    if (isLast) finish();
    else setStep((s) => s + 1);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-16">
      <div className="mb-8">
        <Logo />
      </div>

      <div className="w-full max-w-[460px] rounded-card border border-border bg-surface p-7 shadow-chat">
        <div className="mb-6 flex gap-2">
          {STEPS.map((s, i) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-grad-accent" : "bg-[#23262b]"}`}
            />
          ))}
        </div>

        <div className="mb-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-accent">
          Step {step + 1} of {STEPS.length}
        </div>

        {step === 0 ? (
          <>
            <h1 className="text-[24px]">What&apos;s your monthly income?</h1>
            <p className="mt-1.5 text-[14px] text-muted">After tax, roughly.</p>
            <Field
              label="Monthly income ($)"
              type="number"
              placeholder="4200"
              value={form.income}
              onChange={(v) => set("income", v)}
            />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <h1 className="text-[24px]">Your main monthly expenses</h1>
            <p className="mt-1.5 text-[14px] text-muted">
              Estimates are fine — we&apos;ll refine them together later.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Housing" type="number" placeholder="1500" value={form.housing} onChange={(v) => set("housing", v)} />
              <Field label="Food" type="number" placeholder="500" value={form.food} onChange={(v) => set("food", v)} />
              <Field label="Transport" type="number" placeholder="250" value={form.transport} onChange={(v) => set("transport", v)} />
              <Field label="Entertainment" type="number" placeholder="200" value={form.entertainment} onChange={(v) => set("entertainment", v)} />
              <Field label="Other" type="number" placeholder="400" value={form.other} onChange={(v) => set("other", v)} />
            </div>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <h1 className="text-[24px]">What&apos;s your top goal?</h1>
            <p className="mt-1.5 text-[14px] text-muted">We&apos;ll help you reach it.</p>
            <Field label="Goal name" placeholder="Emergency fund" value={form.goalName} onChange={(v) => set("goalName", v)} />
            <Field label="Target amount ($)" type="number" placeholder="5000" value={form.goalTarget} onChange={(v) => set("goalTarget", v)} />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <h1 className="text-[24px]">What&apos;s your starting point?</h1>
            <p className="mt-1.5 text-[14px] text-muted">
              A quick snapshot of your net worth — you can update it anytime.
            </p>
            <Field label="💰 Checking & Savings" type="number" placeholder="8000" value={form.cash} onChange={(v) => set("cash", v)} />
            <Field label="📈 Investments (401k, IRA, Brokerage)" type="number" placeholder="25000" value={form.investments} onChange={(v) => set("investments", v)} />
            <Field label="💳 Total Debt (cards, loans, mortgage)" type="number" placeholder="12000" value={form.debt} onChange={(v) => set("debt", v)} />
            <button
              type="button"
              onClick={() => finish(false)}
              disabled={saving}
              className="mt-4 text-[13px] text-muted underline-offset-2 transition-colors hover:text-text hover:underline disabled:opacity-40"
            >
              I&apos;ll do this later
            </button>
          </>
        ) : null}

        {error ? <p className="mt-4 text-[13px] text-red-400">{error}</p> : null}

        <div className="mt-7 flex items-center justify-between">
          <button
            type="button"
            onClick={() =>
              step === 0 ? router.push("/dashboard") : setStep((s) => Math.max(0, s - 1))
            }
            disabled={saving}
            className="text-[14px] text-muted transition-colors hover:text-text disabled:opacity-40"
          >
            Back
          </button>
          <Button type="button" onClick={next} disabled={saving}>
            {saving ? "Saving…" : isLast ? "Finish" : "Continue"}
          </Button>
        </div>
      </div>

      <p className="mt-6 text-[12.5px] text-muted">
        You can change all of this later in the app.
      </p>
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  ...props
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <label className="mt-4 flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-muted">{label}</span>
      <input
        {...props}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-[10px] border border-border bg-surface-2 px-3.5 py-2.5 text-[14px] text-text outline-none placeholder:text-[#5b626d] focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
      />
    </label>
  );
}
