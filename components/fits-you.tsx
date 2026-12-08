import { Sparkles } from "lucide-react";

/** On collabs whose poster asked for someone like you (lib/collabs/fit.ts). */
export function FitsYou({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-pop-mint px-2 py-0.5 text-xs font-semibold text-ink ${className}`}
      title="Your city, niche and followers match what this creator is looking for"
    >
      <Sparkles size={12} aria-hidden /> Fits you
    </span>
  );
}
