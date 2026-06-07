import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/admin";
import { AI_MODEL, AI_SYSTEM_PROMPT, BRAND } from "@/lib/constants";
import { money } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const CATEGORIES = ["housing", "food", "transport", "entertainment", "other"] as const;

/** ISO date (YYYY-MM-DD) of the Monday of the current week, in UTC. */
function mondayOfThisWeek(): string {
  const d = new Date();
  const diff = (d.getUTCDay() + 6) % 7; // days since Monday
  d.setUTCDate(d.getUTCDate() - diff);
  return d.toISOString().slice(0, 10);
}

/**
 * Weekly money digest cron. Vercel Cron hits this (GET) on a schedule and
 * automatically attaches `Authorization: Bearer ${CRON_SECRET}`. For each
 * active/trialing user it summarizes their budget/goals/spending via Claude,
 * emails it via Resend, and records it in weekly_digests.
 * Gated: 401 without the secret, 503 until RESEND/ANTHROPIC/service-role are set.
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (!cronSecret || auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const resendKey = process.env.RESEND_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  const admin = createAdminClient();
  if (!resendKey || !anthropicKey || !admin) {
    return NextResponse.json(
      {
        error:
          "Digest isn't fully configured — needs RESEND_API_KEY, ANTHROPIC_API_KEY, and the Supabase service role key.",
      },
      { status: 503 },
    );
  }

  const resend = new Resend(resendKey);
  const anthropic = new Anthropic({ apiKey: anthropicKey });
  const weekStart = mondayOfThisWeek();
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? `https://${BRAND.domain}`;

  const { data: list, error: listErr } = await admin.auth.admin.listUsers({ perPage: 200 });
  if (listErr) {
    console.error("digest: listUsers failed", listErr);
    return NextResponse.json({ error: "Couldn't load users." }, { status: 500 });
  }

  let sent = 0;
  const results: { email: string; status: string }[] = [];

  for (const u of list.users) {
    if (!u.email) continue;
    try {
      const { data: profile } = await admin
        .from("profiles")
        .select("monthly_income, subscription_status")
        .eq("user_id", u.id)
        .maybeSingle();

      // Only email people who currently have access.
      if (!profile || !["active", "trialing"].includes(profile.subscription_status)) {
        results.push({ email: u.email, status: "skipped" });
        continue;
      }

      const [{ data: budgets }, { data: goals }, { data: txns }] = await Promise.all([
        admin
          .from("budgets")
          .select("*")
          .eq("user_id", u.id)
          .order("created_at", { ascending: false })
          .limit(1),
        admin.from("goals").select("name, target_amount, saved_amount").eq("user_id", u.id),
        admin.from("transactions").select("amount").eq("user_id", u.id).gte("logged_at", since),
      ]);

      const budget = budgets?.[0];
      const income = Number(profile.monthly_income ?? 0);
      const expenses = budget
        ? CATEGORIES.reduce((s, c) => s + Number(budget[c] ?? 0), 0)
        : 0;
      const recentSpend = (txns ?? []).reduce((s, t) => s + Number(t.amount), 0);
      const goalLines =
        (goals ?? [])
          .map(
            (g) =>
              `${g.name}: ${money(Number(g.saved_amount))} of ${money(Number(g.target_amount))}`,
          )
          .join("; ") || "no goals yet";

      const context = `Monthly income: ${money(income)}. Budgeted monthly expenses: ${money(
        expenses,
      )}. Left over: ${money(income - expenses)}. Logged spending in the last 30 days: ${money(
        recentSpend,
      )}. Goals: ${goalLines}.`;

      const reply = await anthropic.messages.create({
        model: AI_MODEL,
        max_tokens: 400,
        system: [{ type: "text", text: AI_SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
        messages: [
          {
            role: "user",
            content: `Write this user's warm, encouraging weekly money digest based on their data below. 2–3 short paragraphs of plain text (no markdown headers), under 150 words, and end with one specific action for this week.\n\n${context}`,
          },
        ],
      });

      const summary =
        reply.content
          .map((b) => (b.type === "text" ? b.text : ""))
          .join("")
          .trim() || "Here's your weekly check-in — small steady steps add up. Keep going!";

      await resend.emails.send({
        from: `Stara Finance <noreply@${BRAND.domain}>`,
        to: u.email,
        subject: "Your weekly money digest 📬",
        text: `${summary}\n\n— Stara Finance\nOpen your dashboard: ${siteUrl}/dashboard\n\nEducational information only, not financial advice.`,
      });

      await admin.from("weekly_digests").insert({
        user_id: u.id,
        summary,
        week_start: weekStart,
        sent_at: new Date().toISOString(),
      });

      sent++;
      results.push({ email: u.email, status: "sent" });
    } catch (err) {
      console.error(`digest failed for ${u.email}:`, err);
      results.push({ email: u.email, status: "error" });
    }
  }

  return NextResponse.json({ ok: true, weekStart, sent, total: list.users.length, results });
}
