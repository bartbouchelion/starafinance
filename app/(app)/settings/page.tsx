import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CreditCard } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PageTitle } from "@/components/app/PageTitle";
import { SignOutButton } from "@/components/app/SignOutButton";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings — Stara Finance" };

export default async function SettingsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const { data: profile } = await supabase
    .from("profiles")
    .select("subscription_status, subscription_plan, trial_ends_at")
    .eq("user_id", user.id)
    .single();

  const status: string = profile?.subscription_status ?? "trialing";
  const trialEnds = profile?.trial_ends_at ? new Date(profile.trial_ends_at) : null;
  const daysLeft = trialEnds
    ? Math.max(0, Math.ceil((trialEnds.getTime() - Date.now()) / 86_400_000))
    : null;

  const planLine =
    status === "active"
      ? profile?.subscription_plan === "yearly"
        ? "Pro · Yearly"
        : "Pro · Monthly"
      : status === "trialing"
        ? `Free trial${daysLeft != null ? ` · ${daysLeft} day${daysLeft === 1 ? "" : "s"} left` : ""}`
        : "Inactive";

  return (
    <div className="mx-auto max-w-[700px]">
      <PageTitle title="Settings" subtitle="Manage your plan and account." />

      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[15px] font-semibold">Stara Pro</div>
            <div className="mt-0.5 text-[13.5px] text-muted">{planLine}</div>
          </div>
          <span className="rounded-full border border-accent/25 bg-accent/[0.12] px-3 py-1 text-[12.5px] capitalize text-[#86efac]">
            {status}
          </span>
        </div>
        <div className="mt-4 border-t border-border pt-4">
          <Button type="button" variant="ghost" disabled>
            <CreditCard size={16} /> Manage billing
          </Button>
          <p className="mt-2 text-[12.5px] text-muted">
            Opens the Stripe customer portal — available once billing is connected.
          </p>
        </div>
      </Card>

      <Card className="mb-4">
        <h2 className="mb-3 text-[15px] font-semibold">Account</h2>
        <Row label="Email" value={user.email ?? "—"} />
        <Row label="Weekly digest" value="On · Mondays" />
      </Card>

      <SignOutButton className="inline-flex items-center gap-2 rounded-[10px] border border-border px-[18px] py-2.5 text-[15px] font-semibold text-text transition-colors hover:border-[#3a3d43] hover:bg-surface" />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-border py-2.5 text-[14px] last:border-0">
      <span className="text-muted">{label}</span>
      <span>{value}</span>
    </div>
  );
}
