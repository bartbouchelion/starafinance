"use client";

import { useState } from "react";
import type { FormEvent, InputHTMLAttributes } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { createClient } from "@/lib/supabase/client";

export function AddGoal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") || "").trim();
    const target = Number(data.get("target"));
    const deadline = String(data.get("deadline") || "");

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/auth");
      return;
    }

    const { error } = await supabase.from("goals").insert({
      user_id: user.id,
      name,
      target_amount: Number.isFinite(target) ? target : 0,
      deadline: deadline || null,
    });
    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }
    setSaving(false);
    setOpen(false);
    router.refresh();
  }

  return (
    <div>
      <Button type="button" onClick={() => setOpen((o) => !o)}>
        <Plus size={16} /> Add goal
      </Button>

      {open ? (
        <Card className="mt-3">
          <form
            onSubmit={submit}
            className="grid gap-3 sm:grid-cols-[1fr_140px_160px_auto] sm:items-end"
          >
            <Field label="Goal name" name="name" placeholder="New laptop" />
            <Field label="Target ($)" name="target" type="number" min="1" placeholder="1500" />
            <Field label="By date" name="deadline" type="date" />
            <Button type="submit" disabled={saving}>
              {saving ? "…" : "Save"}
            </Button>
          </form>
          {error ? <p className="mt-2 text-[13px] text-red-400">{error}</p> : null}
        </Card>
      ) : null}
    </div>
  );
}

function Field({
  label,
  ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[12.5px] font-medium text-muted">{label}</span>
      <input
        {...props}
        required
        className="rounded-[10px] border border-border bg-surface-2 px-3 py-2 text-[14px] text-text outline-none placeholder:text-[#5b626d] focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
      />
    </label>
  );
}
