import { redirect } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { PageTitle } from "@/components/app/PageTitle";
import { AddGoal } from "@/components/app/AddGoal";
import { GoalCard } from "@/components/app/GoalCard";
import { createClient } from "@/lib/supabase/server";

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
        title="Goals 🎯"
        subtitle="Set a target and a date — Stara works out the weekly amount."
      />

      <div className="mb-5">
        <AddGoal />
      </div>

      {goals && goals.length ? (
        <div className="flex flex-col gap-4">
          {goals.map((g) => (
            <GoalCard
              key={g.id}
              goal={{
                id: g.id,
                name: g.name,
                target_amount: Number(g.target_amount),
                saved_amount: Number(g.saved_amount),
                deadline: g.deadline,
              }}
            />
          ))}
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
