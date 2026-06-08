import type { ReactNode } from "react";
import { Sidebar } from "@/components/app/Sidebar";
import { MobileNav } from "@/components/app/MobileNav";
import { PageTransition } from "@/components/PageTransition";
import { createClient } from "@/lib/supabase/server";
import { trialDaysLeft } from "@/lib/trial";

/**
 * Shell for the logged-in app pages (dashboard, chat, goals, etc.).
 * Auth + the 7-day-trial paywall are enforced in middleware; here we just
 * surface the user's current plan/trial state in the sidebar badge.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let trialLabel: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("subscription_status, created_at")
      .eq("user_id", user.id)
      .single();

    if (profile?.subscription_status === "active") {
      trialLabel = "Stara Pro";
    } else if (profile?.subscription_status === "trialing") {
      const n = trialDaysLeft(profile.created_at);
      trialLabel = `Free trial · ${n} day${n === 1 ? "" : "s"} left`;
    }
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar trialLabel={trialLabel} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileNav />
        <main className="flex-1 px-5 py-8 md:px-10 md:py-10">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
