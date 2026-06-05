import type { Metadata } from "next";
import { SiteShell } from "@/components/SiteShell";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = { title: "Contact — Stara Finance" };

export default function ContactPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-[560px] px-6 py-28 text-center">
        <h1 className="text-[36px]">Get in touch</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-muted">
          Questions, feedback, or need a hand? Email{" "}
          <a
            href={`mailto:${BRAND.supportEmail}`}
            className="text-accent-light hover:underline"
          >
            {BRAND.supportEmail}
          </a>{" "}
          and we&apos;ll get back to you.
        </p>
      </div>
    </SiteShell>
  );
}
