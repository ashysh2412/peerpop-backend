/**
 * The one unread/waiting count used everywhere (header, tab bar, inbox, group requests, admin).
 * 12px is the smallest text in the app, so badges never go below it.
 */
export function CountBadge({ count, className = "", label }: { count: number | null | undefined; className?: string; label?: string }) {
  if (!count) return null;
  return (
    <span
      aria-label={label}
      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-notify px-1.5 text-xs leading-none font-semibold text-notify-ink tabular-nums ${className}`}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}
