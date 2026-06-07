import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageTitle } from "@/components/app/PageTitle";
import { CreditChecker } from "@/components/app/CreditChecker";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Credit score — Stara Finance" };

export default async function CreditScorePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  return (
    <div className="mx-auto max-w-[820px]">
      <PageTitle
        title="Credit score percentile 💯"
        subtitle="See how your credit score ranks among U.S. consumers."
      />
      <CreditChecker />
    </div>
  );
}
