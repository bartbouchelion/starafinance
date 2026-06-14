import { redirect } from "next/navigation";
import { PageTitle } from "@/components/app/PageTitle";
import { SpendingClient } from "@/components/app/SpendingClient";
import type { ShowcaseTxn } from "@/components/app/PurchasesByMonth";
import { createClient } from "@/lib/supabase/server";

export default async function SpendingPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const { data: txns } = await supabase
    .from("transactions")
    .select("id, description, amount, logged_at, type, category")
    .eq("user_id", user.id)
    .order("logged_at", { ascending: false })
    .limit(500);

  return (
    <div className="mx-auto max-w-[820px]">
      <PageTitle
        title="Spending 💸"
        subtitle="Upload a bank export (CSV or PDF) and see your purchases organized by month."
      />
      <SpendingClient initialTransactions={(txns ?? []) as ShowcaseTxn[]} />
    </div>
  );
}
