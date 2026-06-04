"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { FormEvent, InputHTMLAttributes } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { ForgotPassword } from "@/components/auth/ForgotPassword";

export function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"signin" | "signup">(
    params.get("mode") === "signup" ? "signup" : "signin",
  );
  const isSignup = mode === "signup";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [forgot, setForgot] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");

    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") || "").trim();
    const password = String(data.get("password") || "");
    const supabase = createClient();

    if (isSignup) {
      const { data: result, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/dashboard` },
      });
      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }
      // With email confirmation ON, there's no session yet — prompt to confirm.
      if (!result.session) {
        setNotice("Check your email to confirm your account, then sign in.");
        setMode("signin");
        setLoading(false);
        return;
      }
      router.push("/onboarding");
      router.refresh();
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    }
  }

  function toggleMode() {
    setMode(isSignup ? "signin" : "signup");
    setError("");
    setNotice("");
  }

  if (forgot) {
    return <ForgotPassword onBack={() => setForgot(false)} />;
  }

  return (
    <div className="w-full max-w-[400px] rounded-card border border-border bg-surface p-7 shadow-chat">
      <h1 className="text-[24px]">
        {isSignup ? "Create your account" : "Welcome back"}
      </h1>
      <p className="mt-1.5 text-[14px] text-muted">
        {isSignup
          ? "Start your free trial — no commitment."
          : "Sign in to your Stara Finance account."}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <Field
          label="Email"
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
        />
        <Field
          label="Password"
          type="password"
          name="password"
          placeholder="••••••••"
          minLength={6}
          autoComplete={isSignup ? "new-password" : "current-password"}
        />

        {!isSignup ? (
          <button
            type="button"
            onClick={() => setForgot(true)}
            className="-mt-1 self-end text-[13px] text-accent-light hover:underline"
          >
            Forgot password?
          </button>
        ) : null}

        {error ? <p className="text-[13px] text-red-400">{error}</p> : null}
        {notice ? <p className="text-[13px] text-accent-light">{notice}</p> : null}

        <Button full className="mt-1" disabled={loading}>
          {loading ? "…" : isSignup ? "Create account" : "Sign in"}
        </Button>
      </form>

      <p className="mt-5 text-center text-[14px] text-muted">
        {isSignup ? "Already have an account?" : "New to Stara?"}{" "}
        <button
          type="button"
          onClick={toggleMode}
          className="font-semibold text-accent-light hover:underline"
        >
          {isSignup ? "Sign in" : "Create one"}
        </button>
      </p>
    </div>
  );
}

function Field({
  label,
  ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5 text-left">
      <span className="text-[13px] font-medium text-muted">{label}</span>
      <input
        {...props}
        required
        className="rounded-[10px] border border-border bg-surface-2 px-3.5 py-2.5 text-[14px] text-text outline-none transition-colors placeholder:text-[#5b626d] focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
      />
    </label>
  );
}
