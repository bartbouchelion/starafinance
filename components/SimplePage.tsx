import type { ReactNode } from "react";
import { SiteShell } from "@/components/SiteShell";

/** Centered, readable layout for content pages (legal, about, etc.). */
export function SimplePage({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <SiteShell>
      <article className="mx-auto max-w-[760px] px-6 py-20">
        <h1 className="text-[40px]">{title}</h1>
        {subtitle ? (
          <p className="mt-3 text-[17px] text-muted">{subtitle}</p>
        ) : null}
        <div className="mt-8 flex flex-col gap-4 text-[15px] leading-relaxed text-[#c2c8d1]">
          {children}
        </div>
      </article>
    </SiteShell>
  );
}
