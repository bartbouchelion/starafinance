"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency, todayISO } from "@/lib/networth";

const parseNum = (s: string) => {
  const n = Number(s.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const withCommas = (s: string) => {
  const n = parseNum(s);
  return n ? n.toLocaleString("en-US") : "";
};

function CurrencyField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-muted">{label}</span>
      <div className="flex items-center rounded-[10px] border border-border bg-surface-2 focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/20">
        <span className="pl-3.5 text-[14px] text-muted">$</span>
        <input
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^0-9.,]/g, ""))}
          onBlur={() => onChange(withCommas(value))}
          placeholder="0"
          className="w-full bg-transparent px-2 py-2.5 text-[14px] text-text outline-none placeholder:text-[#5b626d]"
        />
      </div>
    </label>
  );
}

/** Trigger button + add/update modal. Upserts a snapshot for today. */
export function NetWorthModal({
  autoOpen = false,
  latest = null,
  triggerLabel = "Update net worth",
}: {
  autoOpen?: boolean;
  latest?: { cash: number; investments: number; debt: number } | null;
  triggerLabel?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(autoOpen);
  const [cash, setCash] = useState(() => (latest ? withCommas(String(latest.cash)) : ""));
  const [investments, setInvestments] = useState(() =>
    latest ? withCommas(String(latest.investments)) : "",
  );
  const [debt, setDebt] = useState(() => (latest ? withCommas(String(latest.debt)) : ""));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const net = parseNum(cash) + parseNum(investments) - parseNum(debt);

  async function save() {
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
    // One row per day: update today's snapshot instead of duplicating.
    const { error: e } = await supabase.from("net_worth_snapshots").upsert(
      {
        user_id: user.id,
        snapshot_date: todayISO(),
        cash: parseNum(cash),
        investments: parseNum(investments),
        debt: parseNum(debt),
      },
      { onConflict: "user_id,snapshot_date" },
    );
    if (e) {
      setError(e.message);
      setSaving(false);
      return;
    }
    setOpen(false);
    setSaving(false);
    router.refresh();
  }

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => !saving && setOpen(false)}
          />
          <div className="relative w-full max-w-[440px] rounded-card border border-border bg-surface p-6 shadow-chat">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[19px] font-semibold">Update your net worth</h2>
              <button
                type="button"
                onClick={() => !saving && setOpen(false)}
                aria-label="Close"
                className="text-muted transition-colors hover:text-text"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <CurrencyField label="💰 Checking & Savings" value={cash} onChange={setCash} />
              <CurrencyField
                label="📈 Investments (401k, IRA, Brokerage)"
                value={investments}
                onChange={setInvestments}
              />
              <CurrencyField
                label="💳 Total Debt (cards, loans, mortgage)"
                value={debt}
                onChange={setDebt}
              />
            </div>

            <div className="mt-4 rounded-[10px] border border-[#A78BFA]/25 bg-[#A78BFA]/[0.08] px-4 py-3">
              <div className="text-[12.5px] text-muted">Your net worth</div>
              <div className="num text-gradient-purple text-[24px] font-semibold">
                {formatCurrency(net)}
              </div>
            </div>

            {error ? <p className="mt-3 text-[13px] text-red-400">{error}</p> : null}

            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="button" onClick={save} disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
