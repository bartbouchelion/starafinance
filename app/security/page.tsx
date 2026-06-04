import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = { title: "Security — Stara Finance" };

export default function SecurityPage() {
  return (
    <SimplePage
      title="Security"
      subtitle="How we protect your account and your data."
    >
      <h2 className="mt-2 text-[20px]">Encryption</h2>
      <p>All traffic is encrypted in transit with TLS (HTTPS).</p>

      <h2 className="mt-2 text-[20px]">Authentication &amp; access</h2>
      <p>
        Accounts are handled by Supabase Auth, and database row-level security
        ensures you can only ever read or write your own data.
      </p>

      <h2 className="mt-2 text-[20px]">Payments</h2>
      <p>
        Card payments are processed entirely by Stripe. We never store your full
        card details on our servers.
      </p>

      <h2 className="mt-2 text-[20px]">Reporting a problem</h2>
      <p>
        Found a vulnerability? Please email{" "}
        <a href={`mailto:${BRAND.supportEmail}`} className="text-accent-light hover:underline">
          {BRAND.supportEmail}
        </a>{" "}
        and we&apos;ll respond quickly.
      </p>
    </SimplePage>
  );
}
