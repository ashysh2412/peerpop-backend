import { Clapperboard } from "lucide-react";
import Link from "next/link";
import type { ReelIdea } from "@/lib/reel-ideas/rules";

/** The idea itself, in Peerpop black and yellow. `href` makes it a link (Home); without it, it's the full card (idea page). */
export function ReelIdeaCard({ idea, label, href, footer }: { idea: Pick<ReelIdea, "title" | "idea" | "hook">; label: string; href?: string; footer?: React.ReactNode }) {
  const body = (
    <>
      <p className="flex items-center gap-2 text-xs font-extrabold tracking-[0.15em] text-brand">
        <Clapperboard size={15} strokeWidth={2.4} aria-hidden />
        {label}
      </p>
      <h2 className="mt-2 text-xl font-extrabold tracking-tight">{idea.title}</h2>
      <p className={`mt-1.5 text-sm leading-relaxed text-white/85 ${href ? "line-clamp-2" : ""}`}>{idea.idea}</p>
      {idea.hook && (
        <p className="mt-3 inline-block rounded-xl bg-brand px-3 py-2 text-sm font-bold text-ink">Hook: &ldquo;{idea.hook}&rdquo;</p>
      )}
      {footer}
    </>
  );
  return href ? (
    <Link href={href} className="block rounded-2xl bg-ink p-5 text-white transition hover:opacity-95">
      {body}
    </Link>
  ) : (
    <section className="rounded-2xl bg-ink p-5 text-white sm:p-6">{body}</section>
  );
}
