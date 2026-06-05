/**
 * Live-ish stock quotes via Yahoo Finance's public chart endpoint (no API key).
 * Each quote is cached for ~24h (fetch revalidate), so the Stocks page refreshes
 * about once a day. Network/format failures degrade gracefully to "no data".
 */

const STOCKS: { symbol: string; name: string }[] = [
  { symbol: "AAPL", name: "Apple" },
  { symbol: "MSFT", name: "Microsoft" },
  { symbol: "NVDA", name: "Nvidia" },
  { symbol: "AMZN", name: "Amazon" },
  { symbol: "GOOGL", name: "Alphabet" },
  { symbol: "META", name: "Meta Platforms" },
  { symbol: "TSLA", name: "Tesla" },
  { symbol: "AVGO", name: "Broadcom" },
  { symbol: "JPM", name: "JPMorgan Chase" },
  { symbol: "V", name: "Visa" },
  { symbol: "WMT", name: "Walmart" },
  { symbol: "NFLX", name: "Netflix" },
  { symbol: "AMD", name: "AMD" },
  { symbol: "COST", name: "Costco" },
  { symbol: "DIS", name: "Disney" },
];

export type Quote = { symbol: string; name: string; price: number; changePct: number };

async function fetchQuote(symbol: string, name: string): Promise<Quote | null> {
  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=1d`,
      { headers: { "User-Agent": "Mozilla/5.0" }, next: { revalidate: 86400 } },
    );
    if (!res.ok) return null;
    const data = await res.json();
    const m = data?.chart?.result?.[0]?.meta;
    const price = m?.regularMarketPrice;
    const prev = m?.chartPreviousClose ?? m?.previousClose;
    if (typeof price !== "number" || typeof prev !== "number" || prev === 0) return null;
    return { symbol, name, price, changePct: ((price - prev) / prev) * 100 };
  } catch {
    return null;
  }
}

/** Major stocks that are up today, sorted by % change (highest first). */
export async function getRisingStocks(): Promise<Quote[]> {
  const quotes = await Promise.all(STOCKS.map((s) => fetchQuote(s.symbol, s.name)));
  return quotes
    .filter((q): q is Quote => q !== null && q.changePct > 0)
    .sort((a, b) => b.changePct - a.changePct);
}
