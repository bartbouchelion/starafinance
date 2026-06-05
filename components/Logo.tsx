import Link from "next/link";
import { BRAND } from "@/lib/constants";

/**
 * Black rounded-square brand mark. The logo PNG already has a black background
 * and is a centered square, so it fills the box and the rounded corners clip
 * cleanly. Plain <img> (not next/image) to serve the asset untouched.
 */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <span
      className="inline-block shrink-0 overflow-hidden rounded-lg border border-[#1c1c1f] bg-black"
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.png" alt="" className="h-full w-full object-cover" />
    </span>
  );
}

/** Brand mark + "starafinance" wordmark, linking home by default. */
export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      aria-label={BRAND.displayName}
      className="flex items-center gap-2.5 font-display text-[19px] font-semibold tracking-[-0.02em] text-text"
    >
      <LogoMark />
      <span>{BRAND.name}</span>
    </Link>
  );
}
