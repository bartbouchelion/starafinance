import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageTitle } from "@/components/app/PageTitle";
import { NetWorthChecker } from "@/components/app/NetWorthChecker";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Net worth — Stara Finance" };

export default async function NetWorthPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  return (
    <div className="mx-auto max-w-[820px]">
      <PageTitle
        title="Net worth percentile 💰"
        subtitle="See how your net worth stacks up against others your age."
      />
      <NetWorthChecker />
    </div>
  );
}
