import Link from "next/link";
import { BrandTagline } from "./brand-tagline";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-line pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-8 text-sm text-muted">
        <div className="mr-auto flex w-full items-center gap-3 sm:w-auto">
          <Logo />
          <BrandTagline className="text-[12px]" />
        </div>
        <Link href="/privacy" className="hover:text-ink">
          Privacy
        </Link>
        <Link href="/terms" className="hover:text-ink">
          Terms
        </Link>
        <a href="mailto:hello@peerpop.in" className="hover:text-ink">
          Contact
        </a>
      </div>
    </footer>
  );
}
