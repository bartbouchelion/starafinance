import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/Button";
import { NAV_LINKS } from "@/lib/constants";

/** Sticky, blurred top navigation used on the marketing pages. */
export function Navbar() {
  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-bg/70 backdrop-blur-md">
      <div className="mx-auto flex h-[66px] max-w-wrap items-center gap-6 px-6">
        <Logo />
        <div className="ml-2 hidden gap-7 text-[15px] text-muted md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-text"
            >
              {link.label}
            </a>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3.5">
          <Button variant="link" href="/auth">
            Sign in
          </Button>
          <Button href="/auth?mode=signup">Start free</Button>
        </div>
      </div>
    </nav>
  );
}
