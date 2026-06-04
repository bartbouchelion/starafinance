import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";

export const metadata: Metadata = { title: "About — Stara Finance" };

export default function AboutPage() {
  return (
    <SimplePage
      title="About Stara Finance"
      subtitle="Money coaching that talks back."
    >
      <p>
        Most money tools hand you a spreadsheet and wish you luck. Stara Finance
        does the opposite: you talk to a friendly AI coach in plain English, and
        it helps you build a budget, set savings goals, understand your spending,
        and plan your way out of debt.
      </p>
      <p>
        Our goal is simple — make managing money feel calm and clear instead of
        stressful and confusing. No jargon, no judgment, no ads, and your data
        stays yours.
      </p>
    </SimplePage>
  );
}
