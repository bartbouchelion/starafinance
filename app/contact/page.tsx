import type { Metadata } from "next";
import { SiteShell } from "@/components/SiteShell";
import { ContactForm } from "@/components/contact/ContactForm";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = { title: "Contact — Stara Finance" };

export default function ContactPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-[560px] px-6 py-20">
        <div className="mb-8 text-center">
          <h1 className="text-[36px]">Get in touch</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-muted">
            Questions, feedback, or need a hand? Send us a note and we&apos;ll
            get back to you. You can also email{" "}
            <a
              href={`mailto:${BRAND.supportEmail}`}
              className="text-accent-light hover:underline"
            >
              {BRAND.supportEmail}
            </a>
            .
          </p>
        </div>
        <ContactForm />
      </div>
    </SiteShell>
  );
}
