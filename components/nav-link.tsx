"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Header and tab-bar link that highlights itself on its own section. */
export function NavLink({
  href,
  children,
  variant = "top",
  match,
  also = [],
  except: skip,
  icon,
}: {
  href: string;
  children: ReactNode;
  variant?: "top" | "tab";
  match?: string;
  /** More sections that count as this one (Opportunities: /collabs and /brands). */
  also?: string[];
  /** A path inside this section that belongs to another tab (your own profile under Creators). */
  except?: string;
  /** Tab bar only: the icon above the label (with any count badge). */
  icon?: ReactNode;
}) {
  const path = usePathname();
  const prefix = match ?? href;
  const within = (p: string) => path === p || path.startsWith(`${p}/`);
  const active = [prefix, ...also].some(within) && !(skip && within(skip));
  if (variant === "tab") {
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`relative flex min-w-0 flex-1 flex-col items-center gap-1 py-1 text-[11px] leading-none sm:text-xs ${active ? "font-semibold text-ink" : "font-medium text-muted"}`}
      >
        {/* The active tab gets a Peerpop-yellow pill behind its icon. */}
        <span
          className={`relative flex h-8 w-14 items-center justify-center rounded-full transition ${active ? "bg-brand" : ""}`}
        >
          {icon}
        </span>
        <span className="max-w-full truncate tracking-[-0.01em]">{children}</span>
      </Link>
    );
  }
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`relative inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition ${
        active
          ? "bg-brand text-ink"
          : "text-ink/70 hover:bg-sunken hover:text-ink"
      }`}
    >
      {children}
    </Link>
  );
}
