import { AI_DISCLAIMER } from "@/lib/constants";

/** Required educational disclaimer, shown under any AI-generated output. */
export function AiDisclaimer({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[11.5px] leading-relaxed text-muted/70 ${className}`}>
      {AI_DISCLAIMER}
    </p>
  );
}
