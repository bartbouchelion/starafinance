import { FEATURES } from "@/lib/constants";

export function Features() {
  return (
    <section id="features" className="py-[72px]">
      <div className="mx-auto max-w-wrap px-6">
        <div className="mb-[46px] max-w-[34em]">
          <div className="mb-3.5 text-[13px] font-semibold uppercase tracking-[0.08em] text-accent">
            What Stara does
          </div>
          <h2 className="text-[29px] md:text-[36px]">
            Eight tools. One simple conversation.
          </h2>
          <p className="mt-3.5 text-[17px] text-muted">
            Everything works the way you&apos;d ask a smart friend who happens to
            be great with money — clear, kind, and never judgmental.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className={`group rounded-card border border-border bg-surface p-6 transition-all duration-200 hover:-translate-y-[3px] hover:border-[#2f3a31] ${
                feature.wide ? "md:col-span-2 md:flex md:items-center md:gap-6" : ""
              }`}
            >
              <div className="mb-[18px] flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[11px] bg-accent/[0.14] text-[21px] text-[#86efac] transition-all duration-200 group-hover:bg-grad-accent group-hover:text-white">
                {feature.icon}
              </div>
              <div>
                <h3 className="mb-2 text-[19px] font-semibold">{feature.title}</h3>
                <p className="text-[14.5px] leading-[1.55] text-muted">
                  {feature.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
