import { ArrowLeft } from "lucide-react";
import Link from "next/link";

/** The one "back to …" link at the top of a page. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-muted hover:text-ink">
      <ArrowLeft size={16} aria-hidden />
      {children}
    </Link>
  );
}
