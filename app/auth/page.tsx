import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { AuthForm } from "@/components/auth/AuthForm";

export default function AuthPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-16">
      <div className="mb-8">
        <Logo />
      </div>

      {/* useSearchParams() needs a Suspense boundary in the App Router */}
      <Suspense fallback={<div className="text-muted">Loading…</div>}>
        <AuthForm />
      </Suspense>

      <p className="mt-8 max-w-[22em] text-center text-[12.5px] leading-relaxed text-[#6b7280]">
        By continuing you agree to our{" "}
        <Link href="/terms" className="underline hover:text-muted">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline hover:text-muted">
          Privacy Policy
        </Link>
        .
      </p>
    </main>
  );
}
