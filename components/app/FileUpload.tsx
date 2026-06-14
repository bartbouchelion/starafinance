"use client";

import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { UploadCloud, FileText, CheckCircle2 } from "lucide-react";
import { parseCsv, type NormalizedTxn, type ParseResult } from "@/lib/parseTransactions";
import { money2 } from "@/lib/format";
import { merchantEmoji } from "@/lib/merchantEmoji";

const MAX_BYTES = 5 * 1024 * 1024; // 5MB

function fmtDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function fmtRange(start: string, end: string): string {
  if (!start) return "";
  if (start === end) return fmtDate(start);
  return `${fmtDate(start)} – ${fmtDate(end)}`;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

type Parsed = Extract<ParseResult, { ok: true }>;

export function FileUpload({
  onParsed,
  onReset,
  disabled,
}: {
  onParsed: (
    transactions: NormalizedTxn[],
    startDate: string,
    endDate: string,
    source: "csv" | "pdf",
  ) => void;
  onReset: () => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<{ name: string; result: Parsed } | null>(null);

  async function handleFile(file: File) {
    setError("");
    setSummary(null);
    onReset();

    const lower = file.name.toLowerCase();
    const isCsv = lower.endsWith(".csv");
    const isPdf = lower.endsWith(".pdf");
    if (!isCsv && !isPdf) {
      setError("Please upload a .csv or .pdf file");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("File must be under 5MB");
      return;
    }

    setBusy(true);
    try {
      let result: ParseResult;
      if (isCsv) {
        result = parseCsv(await file.text());
      } else {
        const base64 = (await readAsDataUrl(file)).split(",")[1] ?? "";
        const res = await fetch("/api/spending/parse-pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: base64 }),
        });
        const json = (await res.json().catch(() => ({}))) as ParseResult & { error?: string };
        result = res.ok
          ? json
          : {
              ok: false,
              error:
                json.error ||
                "We couldn't read this file. Try exporting as CSV from your bank's website.",
            };
      }

      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (!result.transactions.length) {
        setError(
          result.skipped
            ? "No purchases found — this file only had transfers, payments, or refunds."
            : "No transactions found in this file. Try a different date range.",
        );
        return;
      }

      setSummary({ name: file.name, result });
      onParsed(result.transactions, result.startDate, result.endDate, isCsv ? "csv" : "pdf");
    } catch {
      setError("We couldn't read this file. Try exporting as CSV from your bank's website.");
    } finally {
      setBusy(false);
    }
  }

  function onInputChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = ""; // allow re-selecting the same file
  }

  function openPicker() {
    if (!disabled && !busy) inputRef.current?.click();
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.pdf,text/csv,application/pdf"
        onChange={onInputChange}
        className="hidden"
      />

      {summary ? (
        <div className="rounded-[12px] border border-accent/40 bg-accent/[0.06] p-4">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="shrink-0 text-accent" />
            <p className="text-[14px] font-medium text-text">
              {summary.result.transactions.length} transaction
              {summary.result.transactions.length === 1 ? "" : "s"} found
              <span className="text-muted">
                {summary.result.startDate
                  ? ` (${fmtRange(summary.result.startDate, summary.result.endDate)})`
                  : ""}
              </span>
            </p>
          </div>
          <div className="mt-1 flex items-center gap-1.5 pl-[27px] text-[12px] text-muted">
            <FileText size={12} className="shrink-0" />
            <span className="truncate">{summary.name}</span>
            {summary.result.skipped ? (
              <span>· {summary.result.skipped} transfers/payments skipped</span>
            ) : null}
          </div>

          <div className="mt-3 overflow-hidden rounded-[10px] border border-border">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-surface-2 text-[11.5px] uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">Merchant</th>
                  <th className="px-3 py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {summary.result.transactions.slice(0, 5).map((t, i) => (
                  <tr key={i} className="border-t border-border">
                    <td className="whitespace-nowrap px-3 py-2 text-muted">{fmtDate(t.date)}</td>
                    <td className="px-3 py-2 text-[#cdd3dd]">
                      <span className="mr-1.5" aria-hidden>
                        {t.type === "credit" ? "↩️" : merchantEmoji(t.merchant, t.category, t.raw)}
                      </span>
                      {t.merchant}
                    </td>
                    <td
                      className={`num whitespace-nowrap px-3 py-2 text-right ${
                        t.type === "credit" ? "text-accent" : "text-[#cdd3dd]"
                      }`}
                    >
                      {t.type === "credit" ? "+" : ""}
                      {money2(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {summary.result.transactions.length > 5 ? (
            <p className="mt-2 text-[12px] text-muted">
              + {summary.result.transactions.length - 5} more
            </p>
          ) : null}

          <button
            type="button"
            onClick={openPicker}
            disabled={disabled || busy}
            className="mt-3 text-[13px] font-medium text-accent hover:underline disabled:opacity-60"
          >
            Choose a different file
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={openPicker}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
          disabled={disabled || busy}
          className={`flex flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed px-6 py-9 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
            dragging ? "border-accent/70 bg-accent/[0.06]" : "border-border bg-surface-2 hover:border-accent/40"
          }`}
        >
          <UploadCloud size={26} className={dragging ? "text-accent" : "text-muted"} />
          <span className="text-[14px] font-medium text-text">
            {busy ? "Reading file…" : "Drag a bank export here, or browse files"}
          </span>
          <span className="text-[12.5px] text-muted">CSV or PDF · up to 5MB</span>
        </button>
      )}

      {error ? <p className="text-[13px] text-red-400">{error}</p> : null}
    </div>
  );
}
