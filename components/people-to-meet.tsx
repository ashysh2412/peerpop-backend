import { ArrowRight, Languages, MapPin, Scale, Sparkles, Wrench } from "lucide-react";
import Link from "next/link";
import { CITIES, LANGUAGES, NICHES, SKILLS, labelFor } from "@/lib/catalog";
import { compactNumber } from "@/lib/format";
import { Avatar } from "./avatar";
import { ConnectPanel } from "./connect-panel";

// MOCKUP ONLY (local pictures for the owner): "People you should meet" replaces "Your collab Jodi".
// Every reason comes from a real profile field: city, niche, skill, language, follower count or join date.

export type Person = {
  user_id: string;
  handle: string;
  display_name: string;
  photo_path: string | null;
  city_slug: string | null;
  niches: string[];
  skills: string[];
  languages: string[];
  max_followers: number | null;
  created_at: string;
};
type Me = { city_slug: string | null; niches: string[]; skills: string[]; languages: string[]; followers: number | null };

const HELPERS = new Set(["editor", "videographer", "photographer", "scriptwriter", "graphic_designer", "makeup_artist", "animator", "drone_pilot", "director", "choreographer"]);

type Why = { icon: typeof MapPin; text: string };

export function reasonsFor(p: Person, me: Me, now: number): Why[] {
  const out: Why[] = [];
  if (me.city_slug && p.city_slug === me.city_slug) out.push({ icon: MapPin, text: `Also in ${labelFor(CITIES, p.city_slug)}` });
  const niche = p.niches.find((n) => me.niches.includes(n));
  if (niche) out.push({ icon: Sparkles, text: `Also makes ${labelFor(NICHES, niche).toLowerCase()} content` });
  const helper = p.skills.find((s) => HELPERS.has(s) && !me.skills.includes(s));
  if (helper) out.push({ icon: Wrench, text: `${labelFor(SKILLS, helper)} for your shoots` });
  const lang = p.languages.find((l) => me.languages.includes(l) && l !== "hindi" && l !== "english");
  if (lang) out.push({ icon: Languages, text: `Speaks ${labelFor(LANGUAGES, lang)} too` });
  if (me.followers && p.max_followers && Math.abs(Math.log(p.max_followers / me.followers)) <= Math.log(3)) out.push({ icon: Scale, text: "Similar audience size" });
  if (now - Date.parse(p.created_at) < 7 * 864e5) out.push({ icon: Sparkles, text: "New this week" });
  return out.slice(0, 2);
}

function Card({ p, why }: { p: Person; why: Why[] }) {
  return (
    <div className="flex w-[168px] shrink-0 snap-start flex-col items-center gap-2 rounded-2xl border border-line p-3 text-center lg:w-auto lg:shrink">
      <Link href={`/creators/${p.handle}`} className="group flex w-full flex-col items-center gap-1.5">
        <Avatar path={p.photo_path} name={p.display_name} size={60} />
        <span className="w-full truncate text-sm font-semibold group-hover:underline">{p.display_name}</span>
        <span className="-mt-1 w-full truncate text-xs text-muted">
          {[p.city_slug ? labelFor(CITIES, p.city_slug) : null, p.max_followers ? `${compactNumber(p.max_followers)} followers` : null].filter(Boolean).join(" · ") || "Creator"}
        </span>
      </Link>
      <ul className="flex w-full flex-col gap-1 rounded-xl bg-brand-soft px-2.5 py-2 text-left text-xs text-brand-ink">
        {why.map((w) => (
          <li key={w.text} className="flex items-start gap-1.5 leading-snug">
            <w.icon size={12} className="mt-0.5 shrink-0" /> <span>{w.text}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto w-full pt-1">
        <ConnectPanel otherId={p.user_id} name={p.display_name} state={{ kind: "none" }} compact />
      </div>
    </div>
  );
}

export function PeopleToMeet({ people, me, now, nudge, skip = [] }: { people: Person[]; me: Me; now: number; nudge?: string | null; skip?: string[] }) {
  const scored = people
    .filter((p) => !skip.includes(p.user_id))
    .map((p) => ({ p, why: reasonsFor(p, me, now) }))
    .filter((x) => x.why.length > 0)
    .slice(0, 6);
  if (scored.length === 0) return null;
  return (
    <section className="card overflow-hidden py-4">
      <div className="flex items-start justify-between gap-3 px-5">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">People you should meet</h2>
          <p className="mt-0.5 text-xs text-muted">Creators, editors and makers near you or in your niche.</p>
        </div>
        <Link href="/creators" className="shrink-0 text-sm font-semibold text-brand-ink hover:underline">
          See all
        </Link>
      </div>
      <div className="mt-3 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:grid lg:grid-cols-3 lg:overflow-visible">
        {scored.map(({ p, why }, i) => (
          <div key={p.user_id} className={`contents ${i >= 3 ? "lg:hidden" : ""}`}>
            <Card p={p} why={why} />
          </div>
        ))}
      </div>
      {nudge && (
        <Link href="/settings/profile" className="mx-5 mt-3 flex items-center gap-1 text-xs font-medium text-brand-ink hover:underline">
          {nudge}
          <ArrowRight size={12} className="shrink-0" />
        </Link>
      )}
    </section>
  );
}
