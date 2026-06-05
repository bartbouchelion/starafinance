import type { ReactNode } from "react";
import { Sidebar } from "@/components/app/Sidebar";
import { MobileNav } from "@/components/app/MobileNav";
import { PageTransition } from "@/components/PageTransition";

/**
 * Shell for the logged-in app pages (dashboard, chat, goals, etc.).
 * Auth/paywall protection via middleware gets added in the Supabase phase.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileNav />
        <main className="flex-1 px-5 py-8 md:px-10 md:py-10">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
