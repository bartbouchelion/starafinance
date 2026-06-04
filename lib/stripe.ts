import Stripe from "stripe";

let cached: Stripe | null = null;

/**
 * Returns a configured Stripe client, or `null` when STRIPE_SECRET_KEY isn't set.
 * Lazy + nullable so importing this never throws before billing is configured —
 * every Stripe route gates on a null check (same pattern as the other services).
 */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!cached) cached = new Stripe(key);
  return cached;
}
