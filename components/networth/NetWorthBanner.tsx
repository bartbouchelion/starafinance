import Link from "next/link";
import { ArrowRight } from "lucide-react";

/** Soft purple reminder shown on the dashboard when the latest snapshot is stale. */
export function NetWorthBanner({
  daysSince,
  href = "/dashboard/networth",
}: {
  daysSince: number;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className="group mb-4 flex items-center justify-between gap-3 rounded-card border border-[#A78BFA]/25 bg-[#A78BFA]/[0.08] px-4 py-3 transition-colors hover:border-[#A78BFA]/45"
    >
      <span className="text-[14px] text-[#d9d2f5]">
        Your net worth was last updated {daysSince} {daysSince === 1 ? "day" : "days"} ago.
      </span>
      <span className="flex shrink-0 items-center gap-1 text-[13px] font-medium text-[#A78BFA]">
        Update now
        <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
