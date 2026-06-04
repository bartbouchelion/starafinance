"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/Logo";
import { APP_NAV } from "@/components/app/nav";

/** Mobile top bar with a horizontally scrollable nav (shown below md). */
export function MobileNav() {
  const pathname = usePathname();
  return (
    <div className="sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur-md md:hidden">
      <div className="flex h-14 items-center px-4">
        <Logo href="/dashboard" />
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
        {APP_NAV.map(({ label, href, Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] transition-colors ${
                active ? "bg-accent/[0.14] text-white" : "text-muted"
              }`}
            >
              <Icon size={15} /> {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
