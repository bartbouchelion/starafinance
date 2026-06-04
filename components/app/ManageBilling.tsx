"use client";

import { useState } from "react";
import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * "Manage billing" button (Settings). POSTs /api/portal and redirects to the
 * Stripe customer portal. Disabled until the user has a Stripe customer
 * (i.e. they've started a subscription).
 */
export function ManageBilling({ hasBilling }: { hasBilling: boolean }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openPortal() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/portal", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      setError(data.error ?? "Couldn't open billing. Please try again.");
    } catch {
      setError("Couldn't reach billing. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button type="button" variant="ghost" onClick={openPortal} disabled={loading || !hasBilling}>
        <CreditCard size={16} /> {loading ? "Opening…" : "Manage billing"}
      </Button>
      <p className="mt-2 text-[12.5px] text-muted">
        {hasBilling
          ? "Opens the Stripe customer portal to update your card, switch plans, or cancel."
          : "Opens the Stripe customer portal — available once you start a subscription."}
      </p>
      {error && (
        <p className="mt-2 text-[12.5px] text-red-400" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
