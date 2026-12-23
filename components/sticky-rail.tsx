/**
 * A side column. It used to stick under the header and scroll on its own when taller than the
 * screen, which meant three separate scrolls on laptops. Now it scrolls with the page, so one
 * scroll moves everything and nothing in it is ever out of reach (owner, 23 Dec).
 */
export function StickyRail({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}
