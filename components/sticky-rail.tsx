/**
 * A side column that sticks just under the header (level with Home's Feed/Collabs tabs) while the
 * page scrolls. If it's taller than the screen, it scrolls on its own, so its bottom is never out of
 * reach. Only on wide screens (lg and up); on phones it's a normal column.
 */
export function StickyRail({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`lg:sticky lg:top-[72px] lg:-mx-1 lg:max-h-[calc(100dvh-88px)] lg:overflow-y-auto lg:overscroll-contain lg:px-1 lg:pb-1 lg:[scrollbar-width:none] ${className}`}
    >
      {children}
    </div>
  );
}
