import { ArrowRight, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { avatarUrl } from "@/lib/profile/avatar";
import { getPublishedEdition, type Edition } from "@/lib/spotlight/editions";
import { NO_THEME, PLATFORM_LABEL, editionLabel, shortCount } from "@/lib/spotlight/rules";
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
  // "Top creator cities" editions keep the plain heading; the theme shows under it.
  const themed = e.category && e.category !== NO_THEME && !e.cities?.length;
  return (
    <section id="spotlight" className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 pt-20">
      <div className="film-grain relative overflow-hidden rounded-[28px] border-[3px] border-ink bg-[#0c0c0c] text-white shadow-[6px_6px_0_var(--ink)]">
        <span aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-brand/20 blur-3xl" />
        <div className="relative flex flex-col items-center gap-3 px-6 pt-10 text-center sm:px-10 sm:pt-12">
          <div className="flex flex-wrap items-center justify-center gap-2 text-[12px] font-semibold tracking-[0.18em]">
            <span className="flex items-center gap-2 text-brand">
              <SpotlightStar size={18} /> PEERPOP SPOTLIGHT
            </span>
            <span className="hidden text-white/30 sm:inline">·</span>
            <span className="text-white/60">EDITION {editionLabel(e.edition)}</span>
          </div>
          <h3 className="max-w-2xl text-4xl leading-[1.05] font-semibold tracking-[-0.02em] sm:text-5xl">
            {themed ? (
              <>
                Celebrating our <span className="text-brand">{e.category}</span>
              </>
            ) : (
              <>
                This week&apos;s <span className="text-brand">Spotlight</span>
              </>
            )}
          </h3>
          {e.cities?.length ? <p className="text-lg font-semibold text-brand sm:text-xl">{e.category}</p> : null}
          <p className="max-w-xl text-base text-white/70 sm:text-lg">
            {e.tagline || "Celebrating creativity. Connecting creators."}
          </p>
          <span className="rounded-full border border-white/20 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-white/60">
            NEW EVERY THURSDAY
          </span>
        </div>
        {e.cities?.length ? (
          <div className={`relative mx-auto grid max-w-5xl gap-2 px-3 pt-10 sm:gap-6 sm:px-10 ${e.cities.length >= 3 ? "grid-cols-3" : e.cities.length === 2 ? "grid-cols-2" : ""}`}>
            {e.cities.map((g) => (
              <div key={g.slug ?? "none"} className="flex min-w-0 flex-col items-center gap-2 rounded-3xl border border-white/10 bg-white/[0.04] px-1.5 pt-4 pb-5 text-center sm:gap-3 sm:px-4 sm:pt-5 sm:pb-6">
                <h4 className="flex max-w-full items-center gap-1 text-sm font-semibold tracking-[-0.01em] sm:text-2xl">
                  <MapPin size={18} className="shrink-0 text-brand" /> <span className="truncate">{g.name}</span>
                </h4>
                {g.href && g.count ? (
                  <Link href={g.href} className="inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold whitespace-nowrap text-ink transition hover:opacity-90 sm:px-3.5 sm:py-1 sm:text-sm">
                    {g.count} creators <ArrowRight size={14} />
                  </Link>
                ) : null}
                <ul className="mt-2 flex w-full flex-col gap-4 md:grid md:grid-cols-3 md:gap-2">
                  {g.creators.slice(0, 3).map((c) => {
                    const url = avatarUrl(c.photo_path);
                    const count = shortCount(c.follower_count);
                    return (
                      <li key={c.award_id} className="flex min-w-0 flex-col items-center gap-1.5">
                        <Link
                          href={`/creators/${c.handle}`}
                          className="relative mx-auto block size-14 overflow-hidden rounded-full bg-white/5 ring-[3px] ring-brand ring-offset-2 ring-offset-[#0c0c0c] transition-transform hover:scale-105 sm:size-[72px]"
                        >
                          {url ? (
                            <Image src={url} alt={c.display_name} fill sizes="72px" className="object-cover" />
                          ) : (
                            <span className="flex h-full items-center justify-center text-2xl text-white/40">{c.display_name.charAt(0)}</span>
                          )}
                        </Link>
                        <span className="mt-1 w-full truncate text-[13px] leading-tight font-semibold">{c.display_name}</span>
                        {count && (
                          <span className="flex flex-col items-center leading-tight">
                            <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-ink">{count}</span>
                            {c.platform && <span className="mt-1 text-[10px] text-white/55">{PLATFORM_LABEL[c.platform]}</span>}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        ) : (
        <ul
          className={`relative mx-auto grid max-w-4xl gap-x-4 gap-y-8 px-6 pt-10 sm:px-10 ${
            shown.length >= 4 ? "grid-cols-2 sm:grid-cols-4" : shown.length === 3 ? "grid-cols-3" : "grid-cols-2"
          }`}
        >
          {shown.map((c) => {
            const url = avatarUrl(c.photo_path);
            const count = [shortCount(c.follower_count), c.platform ? PLATFORM_LABEL[c.platform] : null].filter(Boolean).join(" ");
            return (
              <li key={c.award_id} className="flex min-w-0 flex-col items-center gap-2 text-center">
                <Link
                  href="/spotlight"
                  className="relative block size-24 overflow-hidden rounded-full bg-white/5 ring-[3px] ring-brand ring-offset-4 ring-offset-[#0c0c0c] transition-transform hover:scale-105 sm:size-28"
                >
                  {url ? (
                    <Image src={url} alt={c.display_name} fill sizes="112px" className="object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-3xl text-white/40">{c.display_name.charAt(0)}</span>
                  )}
                </Link>
                <span className="mt-2 w-full truncate text-[15px] leading-tight font-semibold">{c.display_name}</span>
                <span className="-mt-1 w-full truncate text-xs text-white/55">{c.craft}</span>
                {count && <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-bold text-ink">{count}</span>}
              </li>
            );
          })}
        </ul>
        )}
        <div className="relative flex justify-center px-6 pt-10 pb-10 sm:pb-12">
          <Link href="/spotlight" className="btn-primary btn-lg">
            Meet This Week&apos;s Creators <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
