import { redirect } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { PageTitle } from "@/components/app/PageTitle";
import { AddGoal } from "@/components/app/AddGoal";
import { createClient } from "@/lib/supabase/server";
import { money } from "@/lib/format";

function weeklyNeeded(target: number, saved: number, deadline: string | null) {
  if (!deadline) return null;
  const ms = new Date(deadline).getTime() - Date.now();
  const weeks = Math.max(1, Math.ceil(ms / (7 * 24 * 3600 * 1000)));
  return Math.max(0, (target - saved) / weeks);
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default async function GoalsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const { data: goals } = await supabase
    .from("goals")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-[820px]">
      <PageTitle
        title="Goals"
        subtitle="Set a target and a date — Stara works out the weekly amount."
      />

      <div className="mb-5">
        <AddGoal />
      </div>

      {goals && goals.length ? (
        <div className="flex flex-col gap-4">
          {goals.map((g: any) => {
            const target = Number(g.target_amount);
            const saved = Number(g.saved_amount);
            const wk = weeklyNeeded(target, saved, g.deadline);
            return (
              <Card key={g.id}>
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-[17px]">{g.name}</h2>
                  <span className="num text-[14px] text-muted">
                    {money(saved)} / {money(target)}
                  </span>
                </div>
                <ProgressBar value={target > 0 ? (saved / target) * 100 : 0} />
                {wk != null && g.deadline ? (
                  <p className="mt-3 text-[13.5px] text-muted">
                    Set aside{" "}
                    <span className="font-semibold text-accent-light">
                      {money(wk)}/week
                    </span>{" "}
                    to reach this by {fmtDate(g.deadline)}.
                  </p>
                ) : null}
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <p className="text-[14px] text-muted">
            No goals yet. Click <span className="text-text">Add goal</span> to create your first one.
          </p>
        </Card>
      )}
    </div>
  );
}
