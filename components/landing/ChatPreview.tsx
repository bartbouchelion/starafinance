import { LogoMark } from "@/components/Logo";

/**
 * Static "AI coach" chat mock shown in the hero. Purely decorative — the real,
 * streaming chat lives at /chat.
 */
export function ChatPreview() {
  return (
    <div className="rounded-card border border-border bg-surface p-[18px] shadow-chat">
      {/* Header */}
      <div className="mb-4 flex items-center gap-2.5 border-b border-border pb-3.5">
        <LogoMark size={24} />
        <span className="text-[14px] font-semibold">AI coach</span>
        <span className="ml-auto flex items-center gap-1.5 text-[12px] text-[#5dca8f]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#5dca8f]" />
          online
        </span>
      </div>

      {/* User message */}
      <div className="mb-3 flex justify-end">
        <div className="max-w-[84%] rounded-[13px] rounded-br-[4px] bg-grad-accent px-3.5 py-[11px] text-[14px] leading-snug text-white">
          I make $4,200/month. Rent is $1,500. Help me build a budget.
        </div>
      </div>

      {/* AI message with a mini budget plan */}
      <div className="mb-3 flex">
        <div className="max-w-[84%] rounded-[13px] rounded-bl-[4px] border border-border bg-surface-2 px-3.5 py-[11px] text-[14px] leading-snug text-[#e7eaef]">
          Nice — let&apos;s keep it simple. Here&apos;s a starting plan based on
          the 50/30/20 idea, tuned to your rent:
          <div className="mt-2.5 border-t border-dashed border-[#2c2f34] pt-2.5">
            <PlanRow label="Needs (rent, bills, food)" amount="$2,310" width="55%" />
            <PlanRow label="Wants (fun, dining out)" amount="$1,050" width="25%" className="mt-2" />
            <PlanRow label="Save & invest" amount="$840" width="20%" className="mt-2" />
          </div>
        </div>
      </div>

      {/* Typing indicator */}
      <div className="flex">
        <div className="max-w-[84%] rounded-[13px] rounded-bl-[4px] border border-border bg-surface-2 px-3.5 py-[11px] text-[14px] text-[#e7eaef]">
          <span className="inline-flex gap-1 align-middle">
            <span className="h-1.5 w-1.5 animate-blink rounded-full bg-muted" />
            <span className="h-1.5 w-1.5 animate-blink rounded-full bg-muted [animation-delay:.2s]" />
            <span className="h-1.5 w-1.5 animate-blink rounded-full bg-muted [animation-delay:.4s]" />
          </span>
          &nbsp;Want me to turn that $840 into an emergency-fund goal?
        </div>
      </div>
    </div>
  );
}

function PlanRow({
  label,
  amount,
  width,
  className = "",
}: {
  label: string;
  amount: string;
  width: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex justify-between text-[13px] text-[#cdd3dd]">
        <span>{label}</span>
        <b className="num font-semibold text-white">{amount}</b>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#23262b]">
        <i className="block h-full rounded-full bg-grad-accent" style={{ width }} />
      </div>
    </div>
  );
}
