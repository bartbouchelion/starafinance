import { redirect } from "next/navigation";
import { PageTitle } from "@/components/app/PageTitle";
import { SpendingClient } from "@/components/app/SpendingClient";
import { createClient } from "@/lib/supabase/server";

export default async function SpendingPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const { data: txns } = await supabase
    .from("transactions")
    .select("id, description, amount, logged_at, type")
    .eq("user_id", user.id)
    .order("logged_at", { ascending: false })
    .limit(30);

  return (
    <div className="mx-auto max-w-[820px]">
      <PageTitle
        title="Spending analyzer 💸"
        subtitle="Upload a bank export (CSV or PDF) or paste purchases — get a plain-English read on where your money goes."
      />
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <SpendingClient initialTransactions={(txns ?? []) as any} />
    </div>
  );
}
