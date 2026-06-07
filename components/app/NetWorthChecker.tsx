"use client";

import { useState } from "react";
import type { FormEvent, InputHTMLAttributes } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PercentileRing } from "@/components/app/PercentileRing";
import { netWorthPercentile, ageBracket, encouragement, ordinal } from "@/lib/percentiles";
import { money } from "@/lib/format";

export function NetWorthChecker() {
  const [result, setResult] = useState<{ pct: number; nw: number; age: number } | null>(null);
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const nw = Number(f.get("networth"));
    const age = Number(f.get("age"));
    if (!Number.isFinite(nw) || !Number.isFinite(age) || age < 18 || age > 100) {
      setError("Enter a net worth and an age between 18 and 100.");
      return;
    }
    setError("");
    setResult({ pct: netWorthPercentile(nw, age), nw, age });
  }

  return (
    <>
      <Card>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_130px_auto] sm:items-end">
          <Field label="Estimated net worth ($)" name="networth" type="number" placeholder="50000" />
          <Field label="Your age" name="age" type="number" min="18" max="100" placeholder="30" />
          <Button type="submit">Check percentile</Button>
        </form>
        {error ? <p className="mt-2 text-[13px] text-red-400">{error}</p> : null}
      </Card>

      {result ? (
        <Card className="mt-4 flex flex-col items-center text-center">
          <p className="mb-5 max-w-[36ch] text-[15.5px] font-medium leading-relaxed text-[#d4dae3]">
            {encouragement(result.pct)}
          </p>
          <PercentileRing percentile={result.pct} />
          <p className="mt-5 max-w-[42ch] text-[14px] leading-relaxed text-muted">
            A net worth of{" "}
            <span className="num font-semibold text-text">{money(result.nw)}</span> at age{" "}
            {result.age} is around the{" "}
            <span className="font-semibold text-text">{ordinal(result.pct)}</span> percentile for
            U.S. households in the {ageBracket(result.age)} age group.
          </p>
        </Card>
      ) : null}

      <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
        Estimates based on the Federal Reserve&apos;s 2022 Survey of Consumer Finances. For general
        information only — not financial advice.
      </p>
    </>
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
