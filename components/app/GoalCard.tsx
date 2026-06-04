"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { createClient } from "@/lib/supabase/client";
import { money } from "@/lib/format";

type Goal = {
  id: string;
  name: string;
  target_amount: number;
  saved_amount: number;
  deadline: string | null;
};

function weeklyNeeded(target: number, saved: number, deadline: string | null) {
  if (!deadline) return null;
  const ms = new Date(deadline).getTime() - Date.now();
  const weeks = Math.max(1, Math.ceil(ms / (7 * 24 * 3600 * 1000)));
  return Math.max(0, (target - saved) / weeks);
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function GoalCard({ goal }: { goal: Goal }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const target = Number(goal.target_amount);
  const saved = Number(goal.saved_amount);
  const pct = target > 0 ? (saved / target) * 100 : 0;
  const done = target > 0 && saved >= target;
  const wk = weeklyNeeded(target, saved, goal.deadline);

  async function addMoney(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const add = Number(amount);
    if (!Number.isFinite(add) || add <= 0) {
      setError("Enter an amount greater than 0.");
      return;
    }
    setBusy(true);
    setError("");
    const { error } = await createClient()
      .from("goals")
      .update({ saved_amount: saved + add })
      .eq("id", goal.id);
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    setBusy(false);
    setAmount("");
    setAdding(false);
    router.refresh();
  }

  async function remove() {
    await createClient().from("goals").delete().eq("id", goal.id);
    router.refresh();
  }

  return (
    <Card>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="flex flex-wrap items-center gap-2 text-[17px]">
          {goal.name}
          {done ? (
            <span className="rounded-full border border-accent/25 bg-accent/[0.12] px-2.5 py-0.5 text-[12px] font-semibold text-[#86efac]">
              🎉 Woohoo — you did it!
            </span>
          ) : null}
        </h2>
        <span className="num text-[14px] text-muted">
          {money(saved)} / {money(target)}
        </span>
      </div>

      <ProgressBar value={pct} />

      {!done && wk != null && goal.deadline ? (
        <p className="mt-3 text-[13.5px] text-muted">
          Set aside{" "}
          <span className="font-semibold text-accent-light">{money(wk)}/week</span>{" "}
          to reach this by {fmtDate(goal.deadline)}.
        </p>
      ) : null}

      <div className="mt-3 flex items-center gap-3">
        <Button type="button" variant="ghost" onClick={() => setAdding((o) => !o)}>
          <Plus size={14} /> Add money
        </Button>
        <button
          type="button"
          onClick={remove}
          aria-label={`Delete ${goal.name}`}
          className="ml-auto text-muted transition-colors hover:text-red-400"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {adding ? (
        <form onSubmit={addMoney} className="mt-3 flex items-end gap-2">
          <label className="flex flex-1 flex-col gap-1.5 sm:max-w-[220px]">
            <span className="text-[12.5px] font-medium text-muted">Amount to add ($)</span>
            <input
              type="number"
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="100"
              autoFocus
              className="rounded-[10px] border border-border bg-surface-2 px-3 py-2 text-[14px] text-text outline-none placeholder:text-[#5b626d] focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
            />
          </label>
          <Button type="submit" disabled={busy}>
            {busy ? "…" : "Add"}
          </Button>
        </form>
      ) : null}

      {error ? <p className="mt-2 text-[13px] text-red-400">{error}</p> : null}
    </Card>
  );
}
