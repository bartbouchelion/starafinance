import { PRICING } from "@/lib/constants";

const DAY_MS = 86_400_000;

/**
 * Whole days left in a user's free trial, measured from their signup
 * (`profiles.created_at`) + PRICING.trialDays. Clamped at 0. Single source of
 * truth for the trial length — no DB column to keep in sync.
 */
export function trialDaysLeft(createdAt?: string | null): number {
  if (!createdAt) return 0;
  const ends = new Date(createdAt).getTime() + PRICING.trialDays * DAY_MS;
  return Math.max(0, Math.ceil((ends - Date.now()) / DAY_MS));
}

/** True while the free-trial window is still open. */
export function trialActive(createdAt?: string | null): boolean {
  return trialDaysLeft(createdAt) > 0;
}

export interface AccessProfile {
  subscription_status?: string | null;
  created_at?: string | null;
  stripe_customer_id?: string | null;
}

/**
 * Whether a user may access the paywalled app routes.
 * - `active`   → paying subscriber.
 * - `trialing` → either a Stripe-managed trial (has a customer) OR still inside
 *                the free signup trial window.
 * - anything else (incl. an expired free trial) → blocked → /pricing.
 */
export function hasAccess(p?: AccessProfile | null): boolean {
  if (!p) return false;
  if (p.subscription_status === "active") return true;
  if (p.subscription_status === "trialing") {
    return Boolean(p.stripe_customer_id) || trialActive(p.created_at);
  }
  return false;
}
