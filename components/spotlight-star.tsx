import { Star } from "lucide-react";

/** The Spotlight star: a black star on a Peerpop-yellow coin. Deliberately unlike the Verified tick. */
export function SpotlightStar({ size = 18 }: { size?: number }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-brand text-ink" style={{ width: size, height: size }} aria-hidden>
      <Star size={Math.round(size * 0.6)} fill="currentColor" strokeWidth={0} />
    </span>
  );
}
