import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Starts a Stripe Checkout Session for a subscription (monthly | yearly).
 * Collects the card and starts billing immediately — the 7-day free trial is
 * handled at the app level (signup), before checkout. Returns { url } to
 * redirect to. Gated: 401 if not signed in, 503 until Stripe
 * (secret key + both Price IDs) is configured.
 */
export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const stripe = getStripe();
  const priceMonthly = process.env.STRIPE_PRICE_MONTHLY;
  const priceYearly = process.env.STRIPE_PRICE_YEARLY;
  if (!stripe || !priceMonthly || !priceYearly) {
    return NextResponse.json(
      { error: "Billing isn't live yet — please check back soon." },
      { status: 503 },
    );
  }

  let body: { plan?: string };
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  // Default to yearly to match the pricing UI's default toggle.
  const plan = body.plan === "monthly" ? "monthly" : "yearly";
  const price = plan === "yearly" ? priceYearly : priceMonthly;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin;

  // Reuse an existing Stripe customer if this user already has one.
  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .single();

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      payment_method_collection: "always", // collect the card to start the subscription
      subscription_data: {
        metadata: { user_id: user.id, plan },
      },
      success_url: `${siteUrl}/dashboard`,
      cancel_url: `${siteUrl}/pricing`,
      metadata: { user_id: user.id, plan },
      // Either reuse the saved customer or seed a new one from the user's email.
      ...(profile?.stripe_customer_id
        ? { customer: profile.stripe_customer_id }
        : { customer_email: user.email ?? undefined }),
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Stripe checkout session failed:", err);
    return NextResponse.json(
      { error: "Couldn't start checkout. Please try again." },
      { status: 500 },
    );
  }
}
