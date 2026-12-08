import { Zap } from "lucide-react";

/** Shown on collabs whose poster answers "I'm in" within a few days (lib/collabs/reply-speed.ts). */
export function RepliesFast({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success ${className}`}
      title="This creator usually answers within 3 days"
    >
      <Zap size={12} aria-hidden /> Replies fast
    </span>
  );
}
