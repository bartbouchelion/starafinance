import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Map a Stripe subscription status onto our profiles enum. */
function mapStatus(s: Stripe.Subscription.Status): "active" | "trialing" | "inactive" {
  if (s === "active") return "active";
  if (s === "trialing") return "trialing";
  // past_due, canceled, unpaid, incomplete, incomplete_expired, paused → no access
  return "inactive";
}

/**
 * Stripe webhook. Verifies the signature against the RAW request body, then
 * syncs the user's subscription state into profiles via the service-role client
 * (bypasses RLS). Register the endpoint for:
 *   checkout.session.completed, customer.subscription.updated, customer.subscription.deleted
 */
export async function POST(request: Request) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !webhookSecret) {
    return NextResponse.json({ error: "Stripe webhooks aren't configured." }, { status: 503 });
  }

  const sig = request.headers.get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "Missing signature." }, { status: 400 });

  // Raw body is required for signature verification.
  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  const admin = createAdminClient();
  if (!admin) {
    console.error("Stripe webhook: SUPABASE_SERVICE_ROLE_KEY missing — can't update profiles.");
    return NextResponse.json({ error: "Server not configured." }, { status: 503 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.user_id;
        const plan = session.metadata?.plan === "yearly" ? "yearly" : "monthly";
        const customerId =
          typeof session.customer === "string" ? session.customer : session.customer?.id ?? null;

        // Trial vs active depends on the subscription's own status.
        let status: "active" | "trialing" = "active";
        if (session.subscription) {
          const subId =
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription.id;
          const sub = await stripe.subscriptions.retrieve(subId);
          status = sub.status === "trialing" ? "trialing" : "active";
        }

        if (userId) {
          const { error } = await admin
            .from("profiles")
            .update({
              subscription_status: status,
              subscription_plan: plan,
              stripe_customer_id: customerId,
            })
            .eq("user_id", userId);
          if (error) console.error("profiles update (checkout.completed) failed:", error);
        }
        break;
      }

      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const userId = sub.metadata?.user_id;
        const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
        const plan = sub.metadata?.plan === "yearly" ? "yearly" : "monthly";

        const patch = {
          subscription_status: mapStatus(sub.status),
          subscription_plan: plan,
          stripe_customer_id: customerId,
        };
        const q = admin.from("profiles").update(patch);
        const { error } = userId
          ? await q.eq("user_id", userId)
          : await q.eq("stripe_customer_id", customerId);
        if (error) console.error("profiles update (subscription.updated) failed:", error);
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const userId = sub.metadata?.user_id;
        const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;

        const q = admin.from("profiles").update({ subscription_status: "inactive" });
        const { error } = userId
          ? await q.eq("user_id", userId)
          : await q.eq("stripe_customer_id", customerId);
        if (error) console.error("profiles update (subscription.deleted) failed:", error);
        break;
      }

      default:
        // Other events are acknowledged but ignored.
        break;
    }
  } catch (err) {
    console.error(`Stripe webhook handler error (${event.type}):`, err);
    return NextResponse.json({ error: "Handler error." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
