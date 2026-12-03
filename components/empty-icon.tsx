import type { LucideIcon } from "lucide-react";

/** The icon at the top of an empty state: one look everywhere, instead of a different emoji per page. */
export function EmptyIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand-ink" aria-hidden>
      <Icon size={24} strokeWidth={2} />
    </span>
  );
}
