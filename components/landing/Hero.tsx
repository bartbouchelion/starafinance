import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { ChatPreview } from "@/components/landing/ChatPreview";

export function Hero() {
  return (
    <header className="mx-auto grid max-w-wrap grid-cols-1 items-center gap-14 px-6 py-[60px] md:grid-cols-[1.05fr_.95fr] md:py-20">
      <div className="animate-up">
        <span className="mb-[22px] inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/[0.14] px-3 py-1.5 text-[13px] text-[#bbf7d0]">
          <span className="h-1.5 w-1.5 rounded-full bg-accent-light" />
          Personal finance, in plain English
        </span>
        <h1 className="text-[40px] md:text-[54px]">
          Money coaching that <span className="text-gradient">talks back.</span>
        </h1>
        <p className="my-[22px] max-w-[31em] text-[18.5px] leading-[1.55] text-muted">
          Stara Finance is a personal finance platform with a built-in AI coach.
          Build a budget, set savings goals, understand your spending, plan your
          debt payoff, get a weekly nudge, and more! Everything&apos;s explained in
          plain English. No spreadsheets. No jargon.
        </p>
        <div className="flex flex-wrap items-center gap-3.5">
          <Button href="/auth?mode=signup">Start free</Button>
          <Button variant="ghost" href="/#features">
            See how it works
          </Button>
        </div>
        <div className="mt-[30px] flex flex-wrap gap-[18px] text-[13.5px] text-muted">
          <Trust>Bank-level security</Trust>
          <Trust>Your data stays yours</Trust>
          <Trust>Cancel anytime</Trust>
        </div>
      </div>

      <div className="animate-up [animation-delay:.15s]">
        <ChatPreview />
      </div>
    </header>
  );
}

function Trust({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="text-accent">✓</span>
      {children}
    </span>
  );
}
