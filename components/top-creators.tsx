import { ArrowRight, BadgeCheck, MapPin } from "lucide-react";
import { cacheLife } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import { CITIES, NICHES, labelFor } from "@/lib/catalog";
import { getTopCreators, TOP_CREATORS_MIN } from "@/lib/creators/public";
import { compactNumber } from "@/lib/format";
import { avatarUrl } from "@/lib/profile/avatar";
import { SpotlightStar } from "./spotlight-star";

async function cachedCreators() {
  "use cache";
  // New big creators and changed photos show within the hour.
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
  return getTopCreators();
}

/**
 * Real Peerpop creators with the biggest audiences, as big photo cards on a black stage
 * (Peerpop yellow + black). Each card opens the creator's public profile. Hidden when too few.
 */
export async function TopCreators() {
  const creators = await cachedCreators();
  if (creators.length < TOP_CREATORS_MIN) return null;
  return (
    <div className="relative flex flex-col gap-8 rounded-[2rem] border-[3px] border-ink bg-ink px-4 py-10 text-white shadow-[6px_6px_0_var(--brand)] sm:px-8 sm:py-12">
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="flex items-center gap-2 rounded-full bg-brand px-4 py-1.5 text-sm font-bold text-ink">
          <SpotlightStar size={18} /> Top creators
        </p>
        <h3 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">Creators already on Peerpop</h3>
        <p className="text-white/70">Real members with real audiences. Join Peerpop to connect and collab with them.</p>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {creators.map((c, i) => {
          const niche = c.niches.slice(0, 2).map((n) => labelFor(NICHES, n)).join(" · ");
          return (
            <li key={c.user_id} className={i >= 8 ? "hidden md:block" : ""}>
              <Link
                href={`/creators/${c.handle}`}
                className="group relative block aspect-[4/5] overflow-hidden rounded-2xl border-2 border-brand bg-white/10 transition hover:-translate-y-1"
              >
                <Image
                  src={avatarUrl(c.photo_path)!}
                  alt={c.display_name}
                  fill
                  sizes="(min-width: 1024px) 260px, (min-width: 768px) 33vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <span className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                {c.spotlight && (
                  <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-ink/90 py-0.5 pr-2 pl-0.5 text-[11px] font-bold text-brand">
                    <SpotlightStar size={16} /> Spotlight
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-3 sm:p-4">
                  <span className="w-fit rounded-full bg-brand px-2.5 py-0.5 text-xs font-bold text-ink sm:text-sm">
                    {compactNumber(c.followers)} {c.verified ? "subs" : "followers"}
                  </span>
                  <span className="flex items-center gap-1.5 text-base leading-tight font-semibold sm:text-lg">
                    <span className="truncate">{c.display_name}</span>
                    {c.verified && <BadgeCheck size={16} className="shrink-0 text-brand" aria-label="Verified YouTube channel" />}
                  </span>
                  <span className="flex min-w-0 items-center gap-1 truncate text-xs text-white/80 sm:text-sm">
                    {c.city_slug ? (
                      <>
                        <MapPin size={12} className="shrink-0" /> <span className="truncate">{labelFor(CITIES, c.city_slug)}</span>
                      </>
                    ) : (
                      <span className="truncate">{niche || "Creator"}</span>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/login" className="btn-primary btn-lg">
          Join Peerpop <ArrowRight size={18} />
        </Link>
        <Link href="/creators" className="btn btn-lg border-2 border-white/60 text-white hover:bg-white/10">
          See more creators
        </Link>
      </div>
    </div>
  );
}
