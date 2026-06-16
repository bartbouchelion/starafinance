import { redirect } from "next/navigation";
import { PageTitle } from "@/components/app/PageTitle";
import { Card } from "@/components/ui/Card";
import { StatCards } from "@/components/networth/StatCards";
import { NetWorthChart } from "@/components/networth/NetWorthChart";
import { NetWorthModal } from "@/components/networth/NetWorthModal";
import { createClient } from "@/lib/supabase/server";
import { summarize, toSnapshot, type Snapshot } from "@/lib/networth";

export default async function NetWorthPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const { data, error } = await supabase
    .from("net_worth_snapshots")
    .select("id, snapshot_date, cash, investments, debt, total")
    .eq("user_id", user.id)
    .order("snapshot_date", { ascending: true });

  const tableMissing = !!error && /relation|does not exist|schema cache/i.test(error.message);
  const snapshots: Snapshot[] = (data ?? []).map(toSnapshot);
  const summary = summarize(snapshots);
  const latest = snapshots.length ? snapshots[snapshots.length - 1] : null;
  const latestVals = latest
    ? { cash: latest.cash, investments: latest.investments, debt: latest.debt }
    : null;

  return (
    <div className="mx-auto max-w-[900px]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageTitle
          title="Net worth 💰"
          subtitle="Track your cash, investments, and debt over time — and where you're headed."
        />
        {!tableMissing ? (
          <NetWorthModal
            autoOpen={snapshots.length === 0}
            latest={latestVals}
            triggerLabel={snapshots.length ? "Update net worth" : "Add net worth"}
          />
        ) : null}
      </div>

      {tableMissing ? (
        <Card className="mt-4 border-[#A78BFA]/30">
          <p className="text-[14px] leading-relaxed text-muted">
            The net worth table isn’t set up yet. Run{" "}
            <span className="num text-[#A78BFA]">
              supabase/migrations/…net_worth_snapshots.sql
            </span>{" "}
            in your Supabase SQL editor, then refresh this page.
          </p>
        </Card>
      ) : snapshots.length === 0 ? (
        <Card className="mt-4">
          <p className="py-6 text-center text-[14px] text-muted">
            No snapshots yet — add your cash, investments, and debt to start tracking your net worth.
          </p>
        </Card>
      ) : (
        <>
          {summary ? (
            <div className="mt-4">
              <StatCards summary={summary} />
            </div>
          ) : null}
          <Card className="mt-4">
            <h2 className="mb-1 text-[16px] font-semibold">Net worth over time</h2>
            <NetWorthChart snapshots={snapshots} />
          </Card>
        </>
      )}
    </div>
  );
}
