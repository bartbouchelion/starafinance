"use client";

import { useState } from "react";
import type { FormEvent, InputHTMLAttributes } from "react";
import { Button } from "@/components/ui/Button";
import { BRAND } from "@/lib/constants";

type Status = "idle" | "sending" | "sent" | "error";

export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setError("");
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setStatus("error");
        setError(json.error || "Something went wrong. Please try again.");
        return;
      }
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("error");
      setError("Network error — please try again.");
    }
  }

  if (status === "sent") {
    return (
      <div className="rounded-card border border-accent/30 bg-surface p-7 text-center shadow-plan">
        <div className="mb-1.5 text-[20px]">Message sent ✓</div>
        <p className="text-[14px] text-muted">
          Thanks for reaching out — we&apos;ll reply to the email you gave us.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-card border border-border bg-surface p-7"
    >
      <Field label="Your name" name="name" placeholder="Jane Doe" autoComplete="name" />
      <Field
        label="Email"
        name="email"
        type="email"
        placeholder="you@example.com"
        autoComplete="email"
      />
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-muted">Message</span>
        <textarea
          name="message"
          required
          rows={5}
          placeholder="How can we help?"
          className="resize-y rounded-[10px] border border-border bg-surface-2 px-3.5 py-2.5 text-[14px] text-text outline-none transition-colors placeholder:text-[#5b626d] focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
        />
      </label>

      {status === "error" ? (
        <p className="text-[13px] text-red-400">{error}</p>
      ) : null}

      <Button full disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : "Send message"}
      </Button>

      <p className="text-center text-[12.5px] text-muted">
        Prefer email?{" "}
        <a
          href={`mailto:${BRAND.supportEmail}`}
          className="text-accent-light hover:underline"
        >
          {BRAND.supportEmail}
        </a>
      </p>
    </form>
  );
}

function Field({
  label,
  ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-muted">{label}</span>
      <input
        {...props}
        required
        className="rounded-[10px] border border-border bg-surface-2 px-3.5 py-2.5 text-[14px] text-text outline-none transition-colors placeholder:text-[#5b626d] focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
      />
    </label>
  );
}
