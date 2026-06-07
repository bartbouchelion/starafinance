import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// Routes that require a logged-in user.
const PROTECTED = [
  "/dashboard",
  "/chat",
  "/goals",
  "/spending",
  "/debt",
  "/stocks",
  "/net-worth",
  "/credit-score",
  "/settings",
  "/onboarding",
];

// Of those, these also require an active/trialing subscription (paywall).
// Onboarding is excluded so brand-new users can finish setup.
const PAYWALLED = ["/dashboard", "/chat", "/goals", "/spending", "/debt", "/stocks", "/net-worth", "/credit-score", "/settings"];

function matches(path: string, prefixes: string[]) {
  return prefixes.some((p) => path === p || path.startsWith(p + "/"));
}

export async function middleware(request: NextRequest) {
  // Until Supabase is configured, don't gate anything — keeps the UI browsable.
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return NextResponse.next();
  }

  const path = request.nextUrl.pathname;
  const { response, user, supabase } = await updateSession(request);

  // 1) Auth gate
  if (matches(path, PROTECTED) && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth";
    return NextResponse.redirect(url);
  }

  // 2) Paywall gate
  if (matches(path, PAYWALLED) && user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("subscription_status")
      .eq("user_id", user.id)
      .single();

    const active =
      profile?.subscription_status === "active" ||
      profile?.subscription_status === "trialing";

    if (!active) {
      const url = request.nextUrl.clone();
      url.pathname = "/pricing";
      return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/chat/:path*",
    "/goals/:path*",
    "/spending/:path*",
    "/debt/:path*",
    "/stocks/:path*",
    "/net-worth/:path*",
    "/credit-score/:path*",
    "/settings/:path*",
    "/onboarding/:path*",
  ],
};
