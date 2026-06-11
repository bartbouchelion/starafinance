import type { Metadata } from "next";
import { Sora, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/lib/constants";

/**
 * "Technical" font set from the design:
 *  - Sora            -> headings / display   (--font-display)
 *  - IBM Plex Sans   -> body text            (--font-body)
 *  - IBM Plex Mono   -> money amounts        (--font-num)
 * next/font self-hosts these for speed and no layout shift.
 */
const display = Sora({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});
const body = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});
const num = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-num",
  display: "swap",
});

const DESCRIPTION =
  "An AI personal finance coach: build a budget, set savings goals, understand your spending, and plan your debt payoff — all in plain English.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://starafinance.com",
  ),
  title: `${BRAND.displayName} — ${BRAND.tagline}`,
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: BRAND.displayName,
    title: `${BRAND.displayName} — ${BRAND.tagline}`,
    description: DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.displayName} — ${BRAND.tagline}`,
    description: DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${num.variable}`}
    >
      <body>
        {/* z-[1] keeps page content above the fixed background glow/grain */}
        <div className="relative z-[1]">{children}</div>
      </body>
    </html>
  );
}
