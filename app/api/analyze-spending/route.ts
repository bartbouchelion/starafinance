import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AI_MODEL } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const SYSTEM =
  "You are Stara, a friendly personal-finance coach. Analyze the user's recent purchases and give a short, plain-English spending report. Point out 2-3 quiet 'leaks' and give one painless fix for each — no shame, just clarity. Keep it under 150 words, use short lines, and end with one specific action they can take today.";

/** Non-streaming AI spending report over the user's logged transactions. Gated on ANTHROPIC_API_KEY. */
export async function POST() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "The AI analyzer isn't connected yet — add ANTHROPIC_API_KEY to enable it." },
      { status: 503 },
    );
  }

  const { data: txns } = await supabase
    .from("transactions")
    .select("description, amount, category, logged_at")
    .eq("user_id", user.id)
    .order("logged_at", { ascending: false })
    .limit(100);

  if (!txns || txns.length === 0) {
    return NextResponse.json({ error: "Add some purchases first, then analyze." }, { status: 400 });
  }

  type Row = { description: string; amount: number; category?: string | null; logged_at?: string };
  const list = (txns as Row[])
    .map(
      (t) =>
        `- ${t.description}: $${Number(t.amount).toFixed(2)}${t.category ? ` (${t.category})` : ""}`,
    )
    .join("\n");
  const total = (txns as Row[]).reduce((s, t) => s + Number(t.amount), 0);
  const dates = (txns as Row[])
    .map((t) => t.logged_at?.slice(0, 10))
    .filter((d): d is string => Boolean(d))
    .sort();
  const range = dates.length ? ` from ${dates[0]} to ${dates[dates.length - 1]}` : "";

  try {
    const anthropic = new Anthropic({ apiKey });
    const msg = await anthropic.messages.create({
      model: AI_MODEL,
      max_tokens: 400,
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [
        {
          role: "user",
          content: `Here are my purchases${range} (total $${total.toFixed(2)}):\n${list}\n\nGive me my spending report.`,
        },
      ],
    });
    const report = msg.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    return NextResponse.json({ report });
  } catch (err) {
    console.error("Spending analysis error:", err);
    return NextResponse.json(
      { error: "Sorry, the analysis failed. Please try again." },
      { status: 500 },
    );
  }
}
