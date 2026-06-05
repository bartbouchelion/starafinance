import { redirect } from "next/navigation";
import { PageTitle } from "@/components/app/PageTitle";
import { DebtPlanner } from "@/components/app/DebtPlanner";
import { createClient } from "@/lib/supabase/server";

export default async function DebtPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const { data: debts } = await supabase
    .from("debts")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  return (
    <div className="mx-auto max-w-[820px]">
      <PageTitle
        title="💳 Debt payoff planner"
        subtitle="Choose a strategy and tackle your balances in the smartest order."
      />
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <DebtPlanner initialDebts={(debts ?? []) as any} />
    </div>
  );
}
