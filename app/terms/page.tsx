import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";
import { AI_DISCLAIMER, BRAND } from "@/lib/constants";

export const metadata: Metadata = { title: "Terms of Service — Stara Finance" };

export default function TermsPage() {
  return (
    <SimplePage title="Terms of Service" subtitle="Last updated: June 2026">
      <p className="rounded-lg border border-border bg-surface px-4 py-3 text-[13px] text-muted">
        ⚠️ Placeholder copy — please have a professional review this before launch.
      </p>

      <h2 className="mt-2 text-[20px]">Educational use only</h2>
      <p>{AI_DISCLAIMER}</p>

      <h2 className="mt-2 text-[20px]">Your account</h2>
      <p>
        You&apos;re responsible for keeping your login secure and for the
        information you enter. One account per person.
      </p>

      <h2 className="mt-2 text-[20px]">Subscriptions &amp; billing</h2>
      <p>
        Stara Finance starts with a free trial, then renews automatically at the
        plan you chose. You can cancel any time from Settings; billing is handled
        securely by Stripe.
      </p>

      <h2 className="mt-2 text-[20px]">Acceptable use</h2>
      <p>
        Don&apos;t misuse the service, attempt to break it, or use it for
        anything unlawful.
      </p>

      <h2 className="mt-2 text-[20px]">Contact</h2>
      <p>
        Questions about these terms? Email{" "}
        <a href={`mailto:${BRAND.supportEmail}`} className="text-accent-light hover:underline">
          {BRAND.supportEmail}
        </a>
        .
      </p>
    </SimplePage>
  );
}
