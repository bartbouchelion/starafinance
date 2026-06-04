"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

/** Signs the user out via Supabase, then sends them to /auth. */
export function SignOutButton({ className = "" }: { className?: string }) {
  const router = useRouter();

  async function handleClick() {
    await createClient().auth.signOut();
    router.push("/auth");
    router.refresh();
  }

  return (
    <button type="button" onClick={handleClick} className={className}>
      <LogOut size={18} /> Sign out
    </button>
  );
}
