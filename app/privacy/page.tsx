import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = { title: "Privacy Policy — Stara Finance" };

export default function PrivacyPage() {
  return (
    <SimplePage title="Privacy Policy" subtitle="Last updated: June 2026">
      <p className="rounded-lg border border-border bg-surface px-4 py-3 text-[13px] text-muted">
        ⚠️ Placeholder copy — please have a professional review this before launch.
      </p>

      <h2 className="mt-2 text-[20px]">What we collect</h2>
      <p>
        Your account email, the financial details you choose to enter (income,
        budgets, goals, debts, and transactions), your chat messages with the AI
        coach, and basic usage data.
      </p>

      <h2 className="mt-2 text-[20px]">How we use it</h2>
      <p>
        To build your budget and plans, track your goals, generate your weekly
        digest, and process your subscription. We do not sell your data.
      </p>

      <h2 className="mt-2 text-[20px]">Service providers</h2>
      <p>
        We rely on Supabase (database &amp; authentication), Stripe (payments —
        we never see your full card number), Anthropic (which powers the AI
        coach), and Resend (email delivery).
      </p>

      <h2 className="mt-2 text-[20px]">Your choices</h2>
      <p>
        You can export or delete your data at any time. Questions? Email{" "}
        <a href={`mailto:${BRAND.supportEmail}`} className="text-accent-light hover:underline">
          {BRAND.supportEmail}
        </a>
        .
      </p>
    </SimplePage>
  );
}
