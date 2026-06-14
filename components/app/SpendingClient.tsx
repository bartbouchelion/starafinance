"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { AiDisclaimer } from "@/components/Disclaimer";
import { FileUpload } from "@/components/app/FileUpload";
import { createClient } from "@/lib/supabase/client";
import { money } from "@/lib/format";
import type { NormalizedTxn } from "@/lib/parseTransactions";

type Txn = {
  id: string;
  description: string;
  amount: number;
  logged_at: string;
  type?: string | null;
};
type Mode = "upload" | "paste";

// "Starbucks 5.40" -> { description: "Starbucks", amount: 5.4 }
function parseLine(line: string): { description: string; amount: number } | null {
  const m = line.match(/(-?\$?\d[\d,]*\.?\d*)\s*$/);
  if (!m) return null;
  const amount = parseFloat(m[1].replace(/[$,]/g, ""));
  if (!Number.isFinite(amount)) return null;
  const description = line.slice(0, m.index ?? 0).trim() || "Purchase";
  return { description, amount };
}

function fmtDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function fmtRange(start: string, end: string): string {
  if (!start) return "";
  if (start === end) return fmtDate(`${start}T12:00:00`);
  return `${fmtDate(`${start}T12:00:00`)} – ${fmtDate(`${end}T12:00:00`)}`;
}

/**
 * Insert transactions, tagging source/type/raw when those columns exist.
 * If the source/type/raw migration hasn't been applied yet, PostgREST rejects
 * the unknown columns (code PGRST204) — we then retry with the legacy columns
 * so uploads keep working until the migration runs.
 */
async function insertTransactions(
  supabase: ReturnType<typeof createClient>,
  rows: Record<string, unknown>[],
) {
  const { error } = await supabase.from("transactions").insert(rows);
  if (error && /PGRST204|schema cache|column/i.test(`${error.code ?? ""} ${error.message ?? ""}`)) {
    const legacy = rows.map((r) => {
      const copy = { ...r };
      delete copy.source;
      delete copy.type;
      delete copy.raw;
      return copy;
    });
    await supabase.from("transactions").insert(legacy);
  }
}

export function SpendingClient({ initialTransactions }: { initialTransactions: Txn[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("upload");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState("");
  const [error, setError] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [uploaded, setUploaded] = useState<NormalizedTxn[] | null>(null);
  const [range, setRange] = useState<{ start: string; end: string } | null>(null);
  const [uploadedSource, setUploadedSource] = useState<"csv" | "pdf">("csv");

  async function runAnalyze() {
    try {
      const res = await fetch("/api/analyze-spending", { method: "POST" });
      const json = (await res.json().catch(() => ({}))) as { report?: string; error?: string };
      if (!res.ok) {
        setError(json.error || "Couldn't analyze right now.");
        return;
      }
      setReport(json.report || "");
    } catch {
      setError("Network error — please try again.");
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setReport("");

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/auth");
      return;
    }

    if (mode === "upload") {
      if (!uploaded?.length) {
        setError("Upload a file first.");
        setBusy(false);
        return;
      }
      // Each parsed transaction keeps its own date; tag where it came from.
      await insertTransactions(
        supabase,
        uploaded.map((t) => ({
          user_id: user.id,
          description: t.merchant,
          amount: t.amount,
          category: t.category ?? null,
          logged_at: new Date(`${t.date}T12:00:00`).toISOString(),
          type: t.type,
          raw: t.raw,
          source: uploadedSource,
        })),
      );
      setUploaded(null);
      setRange(null);
      router.refresh();
    } else {
      const parsed = text
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map(parseLine)
        .filter((x): x is { description: string; amount: number } => x !== null);

      if (parsed.length) {
        const loggedAt = new Date(`${date}T12:00:00`).toISOString();
        await supabase.from("transactions").insert(
          parsed.map((p) => ({
            user_id: user.id,
            description: p.description,
            amount: p.amount,
            logged_at: loggedAt,
          })),
        );
        setText("");
        router.refresh();
      }
    }

    await runAnalyze();
    setBusy(false);
  }

  async function remove(id: string) {
    await createClient().from("transactions").delete().eq("id", id);
    router.refresh();
  }

  const tab = (active: boolean) =>
    `rounded-[8px] px-3.5 py-1.5 font-medium transition-colors ${
      active ? "bg-surface text-text" : "text-muted hover:text-text"
    }`;

  return (
    <>
      <Card>
        <div className="mb-4 inline-flex gap-1 rounded-[10px] border border-border bg-surface-2 p-1 text-[13px]">
          <button type="button" onClick={() => setMode("upload")} className={tab(mode === "upload")}>
            Upload file
          </button>
          <button type="button" onClick={() => setMode("paste")} className={tab(mode === "paste")}>
            Paste manually
          </button>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3">
          {mode === "upload" ? (
            <FileUpload
              onParsed={(txns, start, end, source) => {
                setUploaded(txns);
                setRange({ start, end });
                setUploadedSource(source);
                setError("");
              }}
              onReset={() => {
                setUploaded(null);
                setRange(null);
              }}
              disabled={busy}
            />
          ) : (
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={6}
              placeholder={"Paste purchases, one per line:\nStarbucks  5.40\nUber  18.20\nNetflix  15.49\nGrocery  62.10"}
              className="resize-y rounded-[10px] border border-border bg-surface-2 px-3.5 py-2.5 text-[14px] text-text outline-none placeholder:text-[#5b626d] focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
            />
          )}

          <div className="flex flex-wrap items-end gap-3">
            {mode === "paste" ? (
              <label className="flex flex-col gap-1.5">
                <span className="text-[12.5px] font-medium text-muted">Date of these purchases</span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded-[10px] border border-border bg-surface-2 px-3 py-2 text-[14px] text-text outline-none [color-scheme:dark] focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
                />
              </label>
            ) : range?.start ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-[12.5px] font-medium text-muted">Date of these purchases</span>
                <span className="rounded-[10px] border border-border bg-surface-2 px-3 py-2 text-[14px] text-text">
                  {fmtRange(range.start, range.end)}
                </span>
              </div>
            ) : null}

            <Button type="submit" disabled={busy || (mode === "upload" && !uploaded?.length)}>
              {busy ? "Analyzing…" : "Save & analyze"}
            </Button>
          </div>
        </form>
      </Card>

      {error ? <p className="mt-3 text-[13px] text-red-400">{error}</p> : null}

      {report ? (
        <Card className="mt-4 border-accent/30">
          <h2 className="mb-2 text-[17px]">Your spending report</h2>
          <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-[#d4dae3]">{report}</p>
          <AiDisclaimer className="mt-3" />
        </Card>
      ) : null}

      {initialTransactions.length ? (
        <Card className="mt-4">
          <h2 className="mb-3 text-[15px] font-semibold">Recent purchases</h2>
          <div className="flex flex-col">
            {initialTransactions.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 border-b border-border py-2 text-[14px] last:border-0"
              >
                <div className="flex min-w-0 items-baseline gap-2.5">
                  <span className="truncate text-[#cdd3dd]">{t.description}</span>
                  <span className="shrink-0 text-[12px] text-muted">{fmtDate(t.logged_at)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`num ${t.type === "credit" ? "text-accent" : "text-muted"}`}>
                    {t.type === "credit" ? "+" : ""}
                    {money(Number(t.amount))}
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(t.id)}
                    aria-label={`Delete ${t.description}`}
                    className="text-muted transition-colors hover:text-red-400"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}
    </>
  );
}
