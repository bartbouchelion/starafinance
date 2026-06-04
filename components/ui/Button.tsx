import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "ghost" | "link";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-grad-accent text-white shadow-[0_8px_24px_-12px_rgba(34,197,94,.7)] hover:bg-grad-accent-hover hover:-translate-y-px",
  ghost: "border border-border text-text hover:border-[#3a3d43] hover:bg-surface",
  link: "text-muted hover:text-text",
};

type CommonProps = {
  variant?: Variant;
  full?: boolean;
  className?: string;
  children: ReactNode;
};

/**
 * Renders an <a> (Next Link) when `href` is given, otherwise a <button>.
 * Keeps every call site consistent with the design's three button styles.
 */
export function Button({
  variant = "primary",
  full = false,
  className = "",
  href,
  children,
  ...rest
}: CommonProps & { href?: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const classes = [
    "inline-flex items-center justify-center gap-2 rounded-[10px] font-sans text-[15px] font-semibold transition-all duration-200",
    "px-[18px] py-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-60",
    VARIANTS[variant],
    full ? "w-full" : "",
    className,
  ].join(" ");

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }
  return (
    <button className={classes} {...rest}>
      {children}
    </button>
  );
}
