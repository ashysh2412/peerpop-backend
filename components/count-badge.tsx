/**
 * The one unread/waiting count used everywhere (header, tab bar, inbox, group requests, admin).
 * 12px is the smallest text in the app, so badges never go below it.
 */
export function CountBadge({
  count,
  className = "",
  label,
  tone = "notify",
}: {
  count: number | null | undefined;
  className?: string;
  label?: string;
  /** "dark": black with yellow digits, for counts that aren't alerts (like open collabs). */
  tone?: "notify" | "dark";
}) {
  if (!count) return null;
  return (
    <span
      aria-label={label}
      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs leading-none font-semibold tabular-nums ${tone === "dark" ? "bg-ink text-brand" : "bg-notify text-notify-ink"} ${className}`}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}
