"use client";

import { useState } from "react";
import type { FormEvent, InputHTMLAttributes } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PercentileRing } from "@/components/app/PercentileRing";
import { creditScorePercentile, avgCreditScoreForAge, encouragement, ordinal } from "@/lib/percentiles";

export function CreditChecker() {
  const [result, setResult] = useState<{ pct: number; score: number; age: number } | null>(null);
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const score = Number(f.get("score"));
    const age = Number(f.get("age"));
    if (!Number.isFinite(score) || score < 300 || score > 850) {
      setError("Enter a credit score between 300 and 850.");
      return;
    }
    if (!Number.isFinite(age) || age < 18 || age > 100) {
      setError("Enter an age between 18 and 100.");
      return;
    }
    setError("");
    setResult({ pct: creditScorePercentile(score), score, age });
  }

  return (
    <>
      <Card>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_130px_auto] sm:items-end">
          <Field label="Your credit score (300–850)" name="score" type="number" min="300" max="850" placeholder="720" />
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
          <p className="mt-5 max-w-[44ch] text-[14px] leading-relaxed text-muted">
            A score of <span className="num font-semibold text-text">{result.score}</span> is around
            the <span className="font-semibold text-text">{ordinal(result.pct)}</span> percentile of
            U.S. consumers. The average for your age group is about{" "}
            <span className="num font-semibold text-text">{avgCreditScoreForAge(result.age)}</span>.
          </p>
        </Card>
      ) : null}

      <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
        Estimates based on the national FICO® score distribution. For general information only — not
        financial advice.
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
