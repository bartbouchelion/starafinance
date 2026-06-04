"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Send } from "lucide-react";
import { LogoMark } from "@/components/Logo";

type Msg = { role: "user" | "assistant"; content: string };

const WELCOME =
  "Hey! I'm Stara, your money coach. Tell me about your income and main expenses and I'll help you build a budget.";

export function ChatClient({ initialMessages }: { initialMessages: Msg[] }) {
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setError("");
    setInput("");
    setBusy(true);
    // Optimistically add the user message + an empty assistant placeholder.
    setMessages((m) => [...m, { role: "user", content: text }, { role: "assistant", content: "" }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      if (!res.ok || !res.body) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        setError(json.error || "Something went wrong. Please try again.");
        setMessages((m) => m.slice(0, -1)); // drop the empty placeholder
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages((m) => {
          const copy = m.slice();
          copy[copy.length - 1] = { role: "assistant", content: acc };
          return copy;
        });
      }
    } catch {
      setError("Network error — please try again.");
      setMessages((m) => m.slice(0, -1));
    } finally {
      setBusy(false);
    }
  }

  const lastIsEmptyAssistant =
    messages.length > 0 &&
    messages[messages.length - 1].role === "assistant" &&
    messages[messages.length - 1].content === "";

  return (
    <div className="flex h-[60vh] flex-col overflow-hidden rounded-card border border-border bg-surface">
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-5">
        {messages.length === 0 ? <Bubble role="assistant" content={WELCOME} /> : null}
        {messages.map((m, i) => (
          <Bubble key={i} role={m.role} content={m.content} />
        ))}
        {busy && lastIsEmptyAssistant ? <TypingDots /> : null}
      </div>

      <div className="border-t border-border p-3">
        {error ? <p className="mb-2 px-1 text-[13px] text-red-400">{error}</p> : null}
        <form onSubmit={send} className="flex items-center gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Message your coach…"
            className="flex-1 rounded-[10px] border border-border bg-surface-2 px-3.5 py-2.5 text-[14px] text-text outline-none placeholder:text-[#5b626d] focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={busy || !input.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-grad-accent text-white transition-all hover:bg-grad-accent-hover disabled:opacity-50"
          >
            <Send size={17} />
          </button>
        </form>
      </div>
    </div>
  );
}

function Bubble({ role, content }: Msg) {
  if (!content) return null; // empty assistant placeholder → TypingDots handles it
  return (
    <div className={`flex items-end gap-2 ${role === "user" ? "justify-end" : ""}`}>
      {role === "assistant" ? <LogoMark size={26} /> : null}
      <div
        className={`max-w-[78%] whitespace-pre-wrap rounded-[13px] px-3.5 py-2.5 text-[14px] leading-relaxed ${
          role === "user"
            ? "rounded-br-[4px] bg-grad-accent text-white"
            : "rounded-bl-[4px] border border-border bg-surface-2 text-[#e7eaef]"
        }`}
      >
        {content}
      </div>
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex items-end gap-2">
      <LogoMark size={26} />
      <div className="rounded-[13px] rounded-bl-[4px] border border-border bg-surface-2 px-3.5 py-3">
        <span className="inline-flex gap-1">
          <span className="h-1.5 w-1.5 animate-blink rounded-full bg-muted" />
          <span className="h-1.5 w-1.5 animate-blink rounded-full bg-muted [animation-delay:.2s]" />
          <span className="h-1.5 w-1.5 animate-blink rounded-full bg-muted [animation-delay:.4s]" />
        </span>
      </div>
    </div>
  );
}
