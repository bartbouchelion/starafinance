"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Fades page content in on every route change. Keyed by pathname so the CSS
 * animation replays whenever the user navigates to a new page.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="animate-page-in">
      {children}
    </div>
  );
}
