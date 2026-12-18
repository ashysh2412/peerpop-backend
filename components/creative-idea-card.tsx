import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { FOOTER, editionLabel, type Teaser } from "@/lib/creative-ideas/rules";

/**
 * The Creative Ideas teaser: black card, yellow label and button. Shows only the teaser, never the idea.
 * Home puts it under the profile card on laptops and under "Just joined" on phones.
 * `highlight`: opened from the email, so it gets a yellow ring (and the page scrolls to it).
 */
export function CreativeIdeaCard({ idea, href, highlight = false }: { idea: Teaser; href: string; highlight?: boolean }) {
  return (
    <section
      data-creative-idea
      aria-label="Creative Ideas"
      className={`scroll-mt-24 rounded-2xl bg-ink px-5 py-4 text-white ${highlight ? "ring-4 ring-brand ring-offset-2 ring-offset-surface" : ""}`}
    >
      <p className="text-xs font-extrabold tracking-[0.16em] text-brand">✦ CREATIVE IDEAS {editionLabel(idea.edition)}</p>
      <h2 className={`mt-1.5 leading-snug font-bold tracking-tight text-lg`}>{idea.title}</h2>
      <p className="mt-1 text-sm leading-relaxed text-white/70">{idea.teaser}</p>
      <Link href={href} className="mt-3.5 flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-brand text-[15px] font-semibold text-ink transition hover:brightness-95">
        Discover the Idea <ArrowRight size={16} aria-hidden />
      </Link>
      <p className="mt-2.5 text-center text-xs text-white/50">{FOOTER}</p>
    </section>
  );
}
