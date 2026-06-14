import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AI_MODEL } from "@/lib/constants";
import { normalizeExtracted } from "@/lib/parseTransactions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BASE64 = 7_500_000; // ~5MB PDF once base64-encoded

const SYSTEM =
  "You extract transactions from bank/credit-card statement PDFs. " +
  "Return ONLY a JSON array — no markdown, no code fences, no explanation. " +
  'Each item: {"date":"YYYY-MM-DD","merchant":string,"amount":number,"type":"debit"|"credit"}. ' +
  "amount is always a positive number. type is debit for money out, credit for money in. " +
  "Exclude transfers, account/credit-card payments, and ATM withdrawals. " +
  "If there are no transactions, return [].";

/** Extract a JSON array from a model response that may include stray prose/fences. */
function extractJsonArray(text: string): unknown {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end === -1 || end < start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

/** Parse a bank-statement PDF into normalized transactions via Claude. */
export async function POST(req: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, error: "Please sign in." }, { status: 401 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        ok: false,
        error: "PDF reading isn't connected yet — upload a CSV, or add ANTHROPIC_API_KEY.",
      },
      { status: 503 },
    );
  }

  const { data } = (await req.json().catch(() => ({}))) as { data?: string };
  if (!data || typeof data !== "string") {
    return NextResponse.json({ ok: false, error: "No file received." }, { status: 400 });
  }
  if (data.length > MAX_BASE64) {
    return NextResponse.json({ ok: false, error: "File must be under 5MB" }, { status: 413 });
  }

  try {
    const anthropic = new Anthropic({ apiKey });
    const msg = await anthropic.messages.create({
      model: AI_MODEL,
      max_tokens: 4096,
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [
        {
          role: "user",
          content: [
            {
              type: "document",
              source: { type: "base64", media_type: "application/pdf", data },
            },
            { type: "text", text: "Extract all transactions from this statement." },
          ],
        },
      ],
    });

    const text = msg.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");

    const items = extractJsonArray(text);
    if (items === null) {
      return NextResponse.json(
        {
          ok: false,
          error: "We couldn't read this file. Try exporting as CSV from your bank's website.",
        },
        { status: 422 },
      );
    }

    return NextResponse.json(normalizeExtracted(items));
  } catch (err) {
    console.error("PDF parse error:", err);
    return NextResponse.json(
      { ok: false, error: "We couldn't read this PDF. Please try again or upload a CSV." },
      { status: 500 },
    );
  }
}
