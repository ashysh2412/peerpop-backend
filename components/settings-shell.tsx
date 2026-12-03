import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { type SettingsMe, SettingsNav } from "./settings-nav";

/**
 * Settings: a grouped section menu on the left (a scrolling row of tabs on phones), and the page
 * title with a way back to your profile above the forms. Password is one more entry, so it feels
 * part of settings, not a separate place.
 */
export function SettingsShell({
  current,
  me,
  title,
  subtitle,
  children,
}: {
  current: "profile" | "password";
  me: SettingsMe | null;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    // Phones: title, then the section tabs, then the forms. Wide: menu on the left beside both.
    <div className="mx-auto grid w-full max-w-[1100px] grid-cols-[minmax(0,1fr)] items-start gap-x-10 gap-y-6 lg:grid-cols-[220px_minmax(0,1fr)]">
      <header className="flex flex-wrap items-end justify-between gap-3 lg:col-start-2 lg:row-start-1">
        <div>
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
        </div>
        {me && (
          <Link
            href={`/creators/${me.handle}`}
            className="btn-secondary btn-sm"
          >
            View my profile <ArrowUpRight size={15} aria-hidden />
          </Link>
        )}
      </header>
      <div className="contents lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:block lg:self-stretch">
        <SettingsNav current={current} me={me} />
      </div>
      <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-2">
        {children}
      </div>
    </div>
  );
}
