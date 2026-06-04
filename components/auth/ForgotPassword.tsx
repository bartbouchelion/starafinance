"use client";

import { useState } from "react";
import type { FormEvent, InputHTMLAttributes } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

/**
 * Forgot-password flow using Supabase's built-in recovery OTP:
 *   1) resetPasswordForEmail → emails a 6-digit code
 *   2) verifyOtp(type:"recovery") → verifies the code + signs the user in
 *   3) updateUser({ password }) → sets the new password
 * (To send the code FROM support@starafinance.com, configure custom SMTP in
 * Supabase Auth; the recovery email template must include {{ .Token }}.)
 */
export function ForgotPassword({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState<"request" | "verify">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim());
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    setNotice(`If an account exists for ${email.trim()}, a verification code is on its way.`);
    setStep("verify");
    setLoading(false);
  }

  async function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    const supabase = createClient();
    const { error: vErr } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: "recovery",
    });
    if (vErr) {
      setError(vErr.message || "That code didn't work — double-check it and try again.");
      setLoading(false);
      return;
    }
    const { error: uErr } = await supabase.auth.updateUser({ password });
    if (uErr) {
      setError(uErr.message);
      setLoading(false);
      return;
    }
    // verifyOtp signed them in; the new password is set — go to the app.
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="w-full max-w-[400px] rounded-card border border-border bg-surface p-7 shadow-chat">
      <h1 className="text-[24px]">Reset password</h1>
      <p className="mt-1.5 text-[14px] text-muted">
        {step === "request"
          ? "Enter your email and we'll send you a verification code."
          : "Enter the code we emailed you, then pick a new password."}
      </p>

      {step === "request" ? (
        <form onSubmit={sendCode} className="mt-6 flex flex-col gap-4">
          <Field
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
          {error ? <p className="text-[13px] text-red-400">{error}</p> : null}
          <Button full className="mt-1" disabled={loading}>
            {loading ? "…" : "Send code"}
          </Button>
        </form>
      ) : (
        <form onSubmit={resetPassword} className="mt-6 flex flex-col gap-4">
          <Field
            label="Verification code"
            inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Code from your email"
            autoComplete="one-time-code"
          />
          <Field
            label="New password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            minLength={6}
            autoComplete="new-password"
          />
          {notice ? <p className="text-[13px] text-accent-light">{notice}</p> : null}
          {error ? <p className="text-[13px] text-red-400">{error}</p> : null}
          <Button full className="mt-1" disabled={loading}>
            {loading ? "…" : "Update password"}
          </Button>
          <button
            type="button"
            onClick={() => {
              setStep("request");
              setError("");
              setNotice("");
            }}
            className="text-[13px] text-muted transition-colors hover:text-text"
          >
            Use a different email
          </button>
        </form>
      )}

      <p className="mt-5 text-center text-[14px] text-muted">
        Remembered it?{" "}
        <button
          type="button"
          onClick={onBack}
          className="font-semibold text-accent-light hover:underline"
        >
          Back to sign in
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
