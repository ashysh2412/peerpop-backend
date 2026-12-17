import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { avatarUrl } from "@/lib/profile/avatar";
import { getPublishedEdition, type Edition } from "@/lib/spotlight/editions";
import { PLATFORM_LABEL, editionLabel, shortCount } from "@/lib/spotlight/rules";
import { SpotlightStar } from "./spotlight-star";

/**
 * The Peerpop Spotlight box on the homepage: this week's edition, its creators' photos and a
 * button to the full page. Hidden until the first edition is published.
 */
export async function SpotlightHome() {
  const { edition } = await getPublishedEdition(null);
  if (!edition || edition.creators.length === 0) return null;
  return <SpotlightHomeBox e={edition} />;
}

export function SpotlightHomeBox({ e }: { e: Edition }) {
  const shown = e.creators.slice(0, 4);
  return (
    <section id="spotlight" className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 pt-20">
    <div className="film-grain overflow-hidden rounded-[28px] border-[3px] border-ink bg-[#0c0c0c] text-white shadow-[6px_6px_0_var(--ink)]">
      <div className="relative grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <span aria-hidden className="pointer-events-none absolute -top-32 left-10 h-64 w-[30rem] rounded-full bg-brand/15 blur-3xl" />
        <div className="relative flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3 text-[12px] font-semibold tracking-[0.2em]">
            <span className="flex items-center gap-2 text-brand">
              <SpotlightStar size={18} /> PEERPOP SPOTLIGHT
            </span>
            <span className="rounded-full border border-white/25 px-2.5 py-0.5 tracking-[0.12em] text-white/70">Every Thursday</span>
          </div>
          <p className="text-[12px] font-semibold tracking-[0.2em] text-white/50">EDITION {editionLabel(e.edition)}</p>
          <h3 className="text-5xl leading-[0.95] font-semibold tracking-[-0.03em] sm:text-6xl">{e.category}</h3>
          {e.tagline && <p className="text-xl font-light text-brand italic">{e.tagline}</p>}
          <Link href="/spotlight" className="btn-primary btn-lg mt-2 self-start">
            Meet This Week&apos;s Creators <ArrowRight size={18} />
          </Link>
        </div>
        <ul className={`relative grid gap-3 ${shown.length === 1 ? "grid-cols-1" : shown.length === 2 || shown.length === 4 ? "grid-cols-2" : "grid-cols-3"}`}>
          {shown.map((c) => {
            const url = avatarUrl(c.photo_path);
            return (
              <li key={c.award_id} className="flex flex-col gap-2">
                <Link href="/spotlight" className="relative block aspect-[4/5] overflow-hidden bg-white/5">
                  {url ? (
                    <Image src={url} alt={c.display_name} fill sizes="(min-width: 1024px) 200px, 30vw" className="object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-4xl text-white/30">{c.display_name.charAt(0)}</span>
                  )}
                </Link>
                <span className="text-sm leading-tight font-semibold">{c.display_name}</span>
                <span className="-mt-1.5 text-xs font-bold text-brand">
                  {[shortCount(c.follower_count), c.platform ? PLATFORM_LABEL[c.platform] : null].filter(Boolean).join(" ")}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
    </section>
  );
}
