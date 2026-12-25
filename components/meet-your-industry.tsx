import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CITIES, NICHES, SKILLS, labelFor } from "@/lib/catalog";
import { compactNumber } from "@/lib/format";
import { getWebsitePicks } from "@/lib/website/picks";
import { Avatar } from "./avatar";

const TILTS = ["-rotate-1", "rotate-1", "rotate-1", "-rotate-1"];

/**
 * "Meet your fellow creators." on the homepage: four real creators the admin picked in Admin → Website creators,
 * with only what visitors already see on Find creators. Hidden when fewer than two are picked.
 */
export async function MeetYourIndustry() {
  const people = await getWebsitePicks(4);
  if (people.length < 2) return null;
  return (
    <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-24 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="flex flex-col items-start gap-4">
        <p className="font-hand text-2xl font-bold text-brand-ink">the people behind the content</p>
        <h2 className="text-[38px] leading-[1.05] font-bold tracking-[-0.035em] sm:text-[52px]">Meet your fellow creators.</h2>
        <p className="max-w-md text-lg leading-relaxed text-muted">
          From your first reel to your next big project, find the people who understand the journey.
        </p>
        <Link href="/creators" className="btn-primary btn-lg transition hover:-rotate-2">
          Discover creators <ArrowRight size={18} />
        </Link>
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {people.map((p, i) => {
          const craft = p.skills[0] ? labelFor(SKILLS, p.skills[0]) : p.niches[0] ? labelFor(NICHES, p.niches[0]) : "Creator";
          const line = [craft, p.city_slug ? labelFor(CITIES, p.city_slug) : null].filter(Boolean).join(" · ");
          return (
            <li key={p.user_id} className={`flex flex-col gap-3 rounded-2xl border-2 border-ink bg-card p-5 shadow-[4px_4px_0_var(--ink)] ${TILTS[i % 4]}`}>
              <div className="flex items-center gap-3">
                <Avatar path={p.photo_path} name={p.display_name} size={52} />
                <span className="min-w-0">
                  <span className="block truncate text-lg font-semibold">{p.display_name}</span>
                  <span className="block truncate text-sm text-muted">{line}</span>
                </span>
              </div>
              {p.max_followers ? (
                <span className="self-start rounded-full bg-pop-yellow px-3 py-1 text-xs font-bold">{compactNumber(p.max_followers)} {p.max_followers_verified ? "subs" : "followers"}</span>
              ) : null}
              <Link href={`/creators/${p.handle}`} className="btn btn-sm mt-auto border-2 border-ink bg-card text-ink hover:bg-sunken">
                Explore profile
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
