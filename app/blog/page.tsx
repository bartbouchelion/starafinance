import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";

export const metadata: Metadata = { title: "Blog — Stara Finance" };

export default function BlogPage() {
  return (
    <SimplePage
      title="Blog"
      subtitle="Plain-English money tips — coming soon."
    >
      <p>
        We&apos;re working on short, practical articles about budgeting, saving,
        and paying off debt. Check back soon.
      </p>
    </SimplePage>
  );
}
