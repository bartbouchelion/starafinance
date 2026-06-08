import type { Metadata } from "next";
import { SiteShell } from "@/components/SiteShell";
import { Pricing } from "@/components/landing/Pricing";
import { PRICING } from "@/lib/constants";

export const metadata: Metadata = { title: "Pricing — Stara Finance" };

const FAQ = [
  {
    q: "How does the free trial work?",
    a: `You get full access for ${PRICING.trialDays} days with no card required. After your trial, add a card to keep going — you're only charged once you subscribe, and there's nothing to cancel if you don't.`,
  },
  {
    q: "Can I switch between monthly and yearly?",
    a: `Yes — change your plan any time from Settings. Going yearly saves you ${PRICING.yearly.savePct}%.`,
  },
  {
    q: "What happens if I cancel?",
    a: "You keep access until the end of your current billing period. Your data always stays yours.",
  },
];

export default function PricingPage() {
  return (
    <SiteShell>
      <Pricing />
      <section className="mx-auto max-w-[760px] px-6 pb-24">
        <h2 className="mb-6 text-center text-[24px]">Frequently asked</h2>
        <div className="flex flex-col gap-3">
          {FAQ.map((item) => (
            <div
              key={item.q}
              className="rounded-card border border-border bg-surface p-5"
            >
              <div className="mb-1.5 font-semibold">{item.q}</div>
              <p className="text-[14.5px] leading-relaxed text-muted">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </SiteShell>
  );
}
