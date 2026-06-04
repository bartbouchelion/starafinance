import type { ReactNode } from "react";

/** Standard elevated surface card. */
export function Card({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`rounded-card border border-border bg-surface p-5 ${className}`}>
      {children}
    </div>
  );
}
