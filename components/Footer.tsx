import { Logo } from "@/components/Logo";
import { BRAND, FOOTER_DISCLAIMER, FOOTER_LINKS } from "@/lib/constants";

/** Site footer with link columns and the required educational disclaimer. */
export function Footer() {
  return (
    <footer className="mt-10 border-t border-border pb-10 pt-[54px]">
      <div className="mx-auto max-w-wrap px-6">
        <div className="flex flex-wrap justify-between gap-10 pb-[34px]">
          <div className="max-w-[22em]">
            <Logo />
            <p className="mt-3.5 text-[14px] leading-relaxed text-muted">
              A calmer way to handle your money — coaching in plain English,
              whenever you need it.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-[54px] gap-y-8">
            {Object.entries(FOOTER_LINKS).map(([heading, links]) => (
              <div key={heading}>
                <h4 className="mb-3.5 font-sans text-[13px] font-semibold tracking-[0.04em] text-muted">
                  {heading}
                </h4>
                {links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    className="mb-2.5 block text-[14px] text-[#c2c8d1] transition-colors hover:text-white"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-4 border-t border-border pt-6">
          <p className="max-w-[42em] text-[12.5px] leading-relaxed text-[#6b7280]">
            {FOOTER_DISCLAIMER}
          </p>
          <p className="text-[12.5px] text-[#6b7280]">© 2026 {BRAND.name}</p>
        </div>
      </div>
    </footer>
  );
}
