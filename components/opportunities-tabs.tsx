import Link from "next/link";

const ON = "tab flex flex-1 items-center justify-center gap-1.5 bg-brand font-semibold text-ink hover:text-ink";
const OFF = "tab flex flex-1 items-center justify-center gap-1.5";

/** The top of Opportunities: creator collabs (/collabs) and brand collabs (/brands) as two tabs. */
export function OpportunitiesTabs({ current, brandNew = 0 }: { current: "collabs" | "brands"; brandNew?: number }) {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="page-title">Opportunities</h1>
      <nav className="tabs w-full border border-line bg-card!">
        <Link href="/collabs" className={current === "collabs" ? ON : OFF} aria-current={current === "collabs" ? "page" : undefined}>
          Creative Projects
        </Link>
        <Link href="/brands" className={current === "brands" ? ON : OFF} aria-current={current === "brands" ? "page" : undefined}>
          Brand Deals
          {brandNew > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-xs font-bold text-brand tabular-nums">{brandNew}</span>
          )}
        </Link>
      </nav>
    </div>
  );
}
