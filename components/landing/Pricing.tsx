"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { PRICING } from "@/lib/constants";

export function Pricing() {
  const [yearly, setYearly] = useState(true); // default to Yearly so the savings show first
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const plan = yearly ? PRICING.yearly : PRICING.monthly;

  async function startCheckout() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: yearly ? "yearly" : "monthly" }),
      });
      // Not signed in yet — create an account first, then come back to subscribe.
      if (res.status === 401) {
        window.location.href = "/auth?mode=signup";
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      setError(data.error ?? "Couldn't start checkout. Please try again.");
    } catch {
      setError("Couldn't reach checkout. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="pricing" className="py-[72px]">
      <div className="mx-auto max-w-[520px] px-6 text-center">
        <div className="mb-[26px]">
          <div className="mb-3.5 text-[13px] font-semibold uppercase tracking-[0.08em] text-accent">
            Pricing
          </div>
          <h2 className="text-[29px] md:text-[36px]">
            One simple plan. Cancel anytime.
          </h2>
        </div>

        {/* Billing toggle */}
        <div
          className="relative inline-flex rounded-full border border-border bg-surface p-1"
          role="group"
          aria-label="Billing period"
        >
          <span
            aria-hidden
            className={`absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-full bg-grad-accent transition-transform duration-300 ${
              yearly ? "translate-x-0" : "translate-x-full"
            }`}
          />
          <button
            type="button"
            onClick={() => setYearly(true)}
            aria-pressed={yearly}
            className={`relative z-[1] rounded-full px-6 py-2.5 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
              yearly ? "text-white" : "text-muted"
            }`}
          >
            Yearly
          </button>
          <button
            type="button"
            onClick={() => setYearly(false)}
            aria-pressed={!yearly}
            className={`relative z-[1] rounded-full px-6 py-2.5 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
              !yearly ? "text-white" : "text-muted"
            }`}
          >
            Monthly
          </button>
        </div>

        <div className="mt-3.5 h-7">
          {yearly && (
            <span className="inline-block rounded-full border border-accent/25 bg-accent/[0.12] px-3 py-1 text-[13px] text-[#86efac]">
              Save {PRICING.yearly.savePct}% by going yearly
            </span>
          )}
        </div>

        <p className="mx-auto mt-3.5 max-w-[30em] text-[13px] leading-relaxed text-muted">
          No ads, no hidden fees. Your data stays private — we focus on building
          the best product for you.
        </p>

        {/* Plan card */}
        <div className="mt-[34px] rounded-card border border-accent/30 bg-surface p-[30px] text-left shadow-plan">
          <div className="mb-2.5 flex items-center gap-2.5 text-[15px] text-muted">
            Stara Pro
            <span className="rounded-full bg-accent/[0.14] px-2.5 py-1 text-[11px] font-semibold text-[#bbf7d0]">
              Everything included
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-[52px] font-semibold tracking-[-0.02em] tabular-nums">
              {plan.priceLabel}
            </span>
            <span className="text-[16px] text-muted">{plan.per}</span>
          </div>
          <div className="mb-6 mt-1 min-h-[20px] text-[13.5px] text-muted">
            {plan.sub}
          </div>
          <ul className="mb-7 flex flex-col gap-3">
            {PRICING.features.map((feature) => (
              <li
                key={feature}
                className="flex gap-2.5 text-[14.5px] text-[#d4dae3]"
              >
                <span className="text-gradient font-bold">✓</span>
                {feature}
              </li>
            ))}
          </ul>
          <Button full type="button" onClick={startCheckout} disabled={loading}>
            {loading ? "Starting…" : "Get Stara Pro"}
          </Button>
          {error && (
            <p className="mt-2.5 text-center text-[13px] text-red-400" role="alert">
              {error}
            </p>
          )}
        </div>

        <p className="mt-5 text-[12.5px] text-muted">
          {PRICING.trialDays}-day free trial — no card required. You&apos;re only
          charged if you choose to subscribe after it ends, so there&apos;s
          nothing to cancel.
        </p>
      </div>
    </section>
  );
}
