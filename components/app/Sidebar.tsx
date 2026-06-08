"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/Logo";
import { APP_NAV } from "@/components/app/nav";
import { SignOutButton } from "@/components/app/SignOutButton";

/** Desktop left sidebar (hidden on mobile — see MobileNav). */
export function Sidebar({ trialLabel }: { trialLabel?: string | null }) {
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-surface/40 p-4 md:flex">
      <div className="px-2 py-3">
        <Logo href="/dashboard" />
      </div>

      <nav className="mt-4 flex flex-1 flex-col gap-1">
        {APP_NAV.map(({ label, href, Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14.5px] transition-colors ${
                active
                  ? "bg-accent/[0.14] text-white"
                  : "text-muted hover:bg-surface hover:text-white"
              }`}
            >
              <Icon size={18} className={active ? "text-accent-light" : ""} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 border-t border-border pt-4">
        {trialLabel && (
          <div className="mb-3 rounded-[10px] border border-accent/25 bg-accent/[0.08] px-3 py-2.5 text-[12.5px] text-[#bbf7d0]">
            {trialLabel}
          </div>
        )}
        <SignOutButton className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] text-muted transition-colors hover:bg-surface hover:text-white" />
      </div>
    </aside>
  );
}
