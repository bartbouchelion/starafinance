import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AI_MODEL, AI_SYSTEM_PROMPT } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type ChatMsg = { role: "user" | "assistant"; content: string };

/**
 * Streaming AI-coach chat. Persists the user message + assistant reply to
 * Supabase (chat_messages), passes the last 10 messages as context, and caches
 * the system prompt. Returns a plain text stream the client reads incrementally.
 * Gated: returns 503 until ANTHROPIC_API_KEY is set.
 */
export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "The AI coach isn't connected yet — add ANTHROPIC_API_KEY to enable it." },
      { status: 503 },
    );
  }

  let body: { message?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const message = (body.message ?? "").trim();
  if (!message) return NextResponse.json({ error: "Message is empty." }, { status: 400 });

  // Last 10 messages as conversation history (spec §5.1), oldest-first.
  const { data: rows } = await supabase
    .from("chat_messages")
    .select("role, content")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10);
  const history = ((rows ?? []) as ChatMsg[]).reverse();

  // Anthropic requires the first message to be a user turn.
  const convo: ChatMsg[] = [...history];
  while (convo.length && convo[0].role === "assistant") convo.shift();
  convo.push({ role: "user", content: message });

  // Persist the user's message before we start streaming the reply.
  await supabase
    .from("chat_messages")
    .insert({ user_id: user.id, role: "user", content: message });

  const anthropic = new Anthropic({ apiKey });
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let full = "";
      try {
        const llm = anthropic.messages.stream({
          model: AI_MODEL,
          max_tokens: 1024,
          system: [
            {
              type: "text",
              text: AI_SYSTEM_PROMPT,
              cache_control: { type: "ephemeral" },
            },
          ],
          messages: convo as Anthropic.MessageParam[],
        });

        for await (const event of llm) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            full += event.delta.text;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
      } catch (err) {
        console.error("Anthropic stream error:", err);
        if (!full) {
          controller.enqueue(
            encoder.encode("Sorry — I couldn't respond just now. Please try again."),
          );
        }
      } finally {
        // Persist whatever the assistant produced.
        if (full.trim()) {
          await supabase
            .from("chat_messages")
            .insert({ user_id: user.id, role: "assistant", content: full });
        }
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
