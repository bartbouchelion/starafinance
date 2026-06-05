import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TrendingUp, ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { PageTitle } from "@/components/app/PageTitle";
import { Reveal } from "@/components/Reveal";
import { createClient } from "@/lib/supabase/server";
import { getRisingStocks } from "@/lib/stocks";

export const metadata: Metadata = { title: "Stocks — Stara Finance" };

export default async function StocksPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const stocks = await getRisingStocks();

  return (
    <div className="mx-auto max-w-[820px]">
      <PageTitle
        title="Stocks on the rise 📈"
        subtitle="Major stocks that are up today — refreshed daily."
      />

      {stocks.length === 0 ? (
        <Card>
          <p className="text-[14px] text-muted">
            No gainers to show right now — the market may be closed or quiet. Check back tomorrow.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {stocks.map((s, i) => (
            <Reveal key={s.symbol} delay={i * 45}>
              <Card className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/[0.12] text-accent-light">
                    <TrendingUp size={18} />
                  </span>
                  <div>
                    <div className="text-[15px] font-semibold">{s.symbol}</div>
                    <div className="text-[13px] text-muted">{s.name}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="num text-[15px] font-semibold">${s.price.toFixed(2)}</div>
                  <div className="flex items-center justify-end gap-0.5 text-[13px] font-semibold text-accent-light">
                    <ArrowUpRight size={14} /> {s.changePct.toFixed(2)}%
                  </div>
                </div>
              </Card>
            </Reveal>
          ))}
        </div>
      )}

      <p className="mt-5 text-[12.5px] leading-relaxed text-muted">
        Prices may be delayed and are shown for general information only — not investment advice.
      </p>
    </div>
  );
}
