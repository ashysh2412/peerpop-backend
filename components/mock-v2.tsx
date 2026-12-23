// MOCKUP ONLY (local pictures for the owner, 23 Dec 2026 "Homepage Refinement" brief). Not wired to real actions.
import { ArrowRight, BadgeCheck, BadgeIndianRupee, Bookmark, Briefcase, CalendarDays, Eye, Globe, Languages, MapPin, Newspaper, Pencil, Sparkles, Users, Wrench } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CITIES, LANGUAGES, NICHES, SKILLS, labelFor } from "@/lib/catalog";
import { type NewsItem, dateBox, dateRange, shortDate } from "@/lib/news/rules";
import { Avatar } from "./avatar";
import { InstagramIcon, YouTubeIcon } from "./brand-icons";
import { ConnectPanel } from "./connect-panel";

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
  /** Mock: mutual connections (real: mutual_connections RPC). */
  mutual?: number;
  /** Mock: posted or signed in this week. */
  active?: boolean;
};

const profession = (p: Person) => (p.skills[0] ? labelFor(SKILLS, p.skills[0]) : p.niches[0] ? `${labelFor(NICHES, p.niches[0])} creator` : null);

/* ---------- Just joined: cards with photo, name, profession, city, Connect. Only filled-in profiles. ---------- */
export function JustJoinedCards({ people }: { people: Person[] }) {
  const shown = people.filter((p) => profession(p) && p.city_slug).slice(0, 8);
  if (!shown.length) return null;
  return (
    <div className="py-4">
      <div className="flex items-center justify-between px-5">
        <h2 className="text-sm font-semibold">Just joined</h2>
        <Link href="/creators?sort=new" className="text-sm font-semibold text-brand-ink hover:underline">
          See all
        </Link>
      </div>
      <div className="mt-2 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 py-1 [scrollbar-width:none]">
        {shown.map((p) => (
          <div key={p.user_id} className="flex w-[136px] shrink-0 snap-start flex-col items-center gap-1 rounded-2xl border border-line p-3 text-center">
            <Avatar path={p.photo_path} name={p.display_name} size={52} />
            <span className="mt-1 w-full truncate text-sm font-semibold">{p.display_name}</span>
            <span className="w-full truncate text-xs text-ink/80">{profession(p)}</span>
            <span className="flex w-full items-center justify-center gap-0.5 truncate text-xs text-muted">
              <MapPin size={11} className="shrink-0" /> {labelFor(CITIES, p.city_slug!)}
            </span>
            <div className="mt-1.5 w-full">
              <ConnectPanel otherId={p.user_id} name={p.display_name} state={{ kind: "none" }} compact />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- People You Should Know: genuine reasons, follower count not used for ranking. ---------- */
type Me = { city_slug: string | null; niches: string[]; skills: string[]; languages: string[] };
type Why = { icon: typeof MapPin; text: string; weight: number };
const HELPERS = new Set(["editor", "videographer", "photographer", "scriptwriter", "graphic_designer", "makeup_artist", "animator", "drone_pilot", "director", "choreographer"]);

function reasons(p: Person, me: Me): Why[] {
  const out: Why[] = [];
  if (p.mutual) out.push({ icon: Users, text: `${p.mutual} mutual connection${p.mutual > 1 ? "s" : ""}`, weight: 4 });
  if (me.city_slug && p.city_slug === me.city_slug) out.push({ icon: MapPin, text: "Based in your city", weight: 3 });
  if (p.niches.some((n) => me.niches.includes(n))) out.push({ icon: Briefcase, text: "Works in your industry", weight: 3 });
  const helper = p.skills.find((s) => HELPERS.has(s) && !me.skills.includes(s));
  if (helper) out.push({ icon: Wrench, text: `Complementary skill: ${labelFor(SKILLS, helper)}`, weight: 2 });
  const lang = p.languages.find((l) => me.languages.includes(l) && l !== "hindi" && l !== "english");
  if (lang) out.push({ icon: Languages, text: `Speaks ${labelFor(LANGUAGES, lang)}`, weight: 1 });
  if (p.active) out.push({ icon: Sparkles, text: "Active this week", weight: 1 });
  return out.sort((a, b) => b.weight - a.weight);
}

export function PeopleYouShouldKnow({ people, me, skip = [], nudge }: { people: Person[]; me: Me; skip?: string[]; nudge?: string | null }) {
  const scored = people
    .filter((p) => !skip.includes(p.user_id))
    .map((p) => ({ p, why: reasons(p, me) }))
    .filter((x) => x.why.length)
    .sort((a, b) => b.why.reduce((s, w) => s + w.weight, 0) - a.why.reduce((s, w) => s + w.weight, 0))
    .slice(0, 6);
  if (!scored.length) return null;
  return (
    <section className="card overflow-hidden py-4">
      <div className="flex items-start justify-between gap-3 px-5">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">People You Should Know</h2>
          <p className="mt-0.5 text-xs text-muted">Creators and makers to add to your network.</p>
        </div>
        <Link href="/creators" className="shrink-0 text-sm font-semibold text-brand-ink hover:underline">
          See all
        </Link>
      </div>
      <div className="mt-3 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:grid lg:grid-cols-3 lg:overflow-visible">
        {scored.map(({ p, why }, i) => (
          <div key={p.user_id} className={`flex w-[172px] shrink-0 snap-start flex-col items-center gap-1.5 rounded-2xl border border-line p-3 text-center lg:w-auto ${i >= 3 ? "lg:hidden" : ""}`}>
            <Avatar path={p.photo_path} name={p.display_name} size={56} />
            <span className="mt-1 w-full truncate text-sm font-semibold">{p.display_name}</span>
            <span className="-mt-1 w-full truncate text-xs text-muted">{[profession(p), p.city_slug ? labelFor(CITIES, p.city_slug) : null].filter(Boolean).join(" · ") || "Creator"}</span>
            <ul className="flex w-full flex-col gap-1 rounded-xl bg-brand-soft px-2.5 py-2 text-left text-xs text-ink">
              {why.slice(0, 2).map((w) => (
                <li key={w.text} className="flex items-start gap-1.5 leading-snug">
                  <w.icon size={12} className="mt-0.5 shrink-0" /> <span>{w.text}</span>
                </li>
              ))}
            </ul>
            <div className="mt-auto w-full pt-1">
              <ConnectPanel otherId={p.user_id} name={p.display_name} state={{ kind: "none" }} compact />
            </div>
          </div>
        ))}
      </div>
      {nudge && (
        <Link href="/settings/profile" className="mx-5 mt-3 flex items-center gap-1 text-xs font-medium text-ink hover:underline">
          {nudge} <ArrowRight size={12} className="shrink-0" />
        </Link>
      )}
    </section>
  );
}

/* ---------- Creator Industry: Industry News, Brand Deals, Creator Events. ---------- */
export type PeerpopDeal = { id: string; title: string; brand: string; pay: string; deadline: string | null };

function Lead({ item }: { item: NewsItem }) {
  const box = "flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl";
  if (item.kind === "event") {
    const { day, month } = dateBox(item.item_date);
    return (
      <span className={`${box} bg-ink text-brand`}>
        <span className="text-base leading-none font-bold">{day}</span>
        <span className="text-[9px] font-bold tracking-wide">{month}</span>
      </span>
    );
  }
  if (item.kind === "deal") return <span className={`${box} bg-brand-soft text-ink`}><BadgeIndianRupee size={20} /></span>;
  const tag = item.tag ?? "";
  return (
    <span className={`${box} bg-sunken text-ink`}>
      {/youtube/i.test(tag) ? <YouTubeIcon size={20} color /> : /instagram/i.test(tag) ? <InstagramIcon size={20} /> : <Newspaper size={19} />}
    </span>
  );
}

const CATEGORY: Record<string, string> = { YouTube: "Platform update", Instagram: "Platform update", Brands: "Influencer marketing", Creators: "Creator economy" };

function NewsRow({ item, now }: { item: NewsItem; now: number }) {
  return (
    <a href={item.url} className="flex items-start gap-3 rounded-xl p-2 transition hover:bg-sunken">
      <Lead item={item} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs text-muted">{[CATEGORY[item.tag ?? ""] ?? item.tag, shortDate(item.item_date, now)].filter(Boolean).join(" · ")}</span>
        <span className="line-clamp-2 text-sm leading-snug font-semibold">{item.title}</span>
        <span className="block truncate text-xs text-muted">{item.source_name}</span>
      </span>
    </a>
  );
}

function DealRow({ item, now }: { item: NewsItem; now: number }) {
  return (
    <a href={item.url} className="flex items-start gap-3 rounded-xl p-2 transition hover:bg-sunken">
      <Lead item={item} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-xs text-muted">
          <span className="rounded-full border border-line px-1.5 py-px text-[10px] font-semibold text-ink/70">External</span>
          <span className="truncate">{[item.tag, item.place, item.end_date ? `apply by ${shortDate(item.end_date, now)}` : "Always open"].filter(Boolean).join(" · ")}</span>
        </span>
        <span className="line-clamp-2 text-sm leading-snug font-semibold">{item.title}</span>
        <span className="block truncate text-xs text-muted">Source: {item.source_name}</span>
      </span>
    </a>
  );
}

function PeerpopDealRow({ deal }: { deal: PeerpopDeal }) {
  return (
    <Link href={`/brand-collabs/${deal.id}`} className="flex items-start gap-3 rounded-xl p-2 transition hover:bg-sunken">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-ink">
        <BadgeCheck size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-xs text-muted">
          <span className="rounded-full bg-ink px-1.5 py-px text-[10px] font-bold text-brand">On Peerpop</span>
          <span className="truncate">{[deal.pay, deal.deadline].filter(Boolean).join(" · ")}</span>
        </span>
        <span className="line-clamp-2 text-sm leading-snug font-semibold">{deal.title}</span>
        <span className="block truncate text-xs text-muted">{deal.brand} · Tap “I&apos;m in” on Peerpop</span>
      </span>
    </Link>
  );
}

function EventRow({ item }: { item: NewsItem }) {
  const online = /online/i.test(item.place ?? "");
  return (
    <div className="flex items-start gap-3 rounded-xl p-2">
      <Lead item={item} />
      <a href={item.url} className="min-w-0 flex-1">
        <span className="flex items-center gap-1 truncate text-xs text-muted">
          {online ? <Globe size={11} className="shrink-0" /> : <MapPin size={11} className="shrink-0" />}
          {[item.place, online ? "Online" : "In person", dateRange(item.item_date, item.end_date)].filter(Boolean).join(" · ")}
        </span>
        <span className="line-clamp-2 text-sm leading-snug font-semibold hover:underline">{item.title}</span>
        <span className="block truncate text-xs text-muted">Register on official page</span>
      </a>
      <button type="button" aria-label="Save event" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-ink/70">
        <Bookmark size={15} />
      </button>
    </div>
  );
}

function Part({ icon, label, href, children, first }: { icon: ReactNode; label: string; href: string; children: ReactNode; first?: boolean }) {
  return (
    <div className={first ? "" : "border-t border-line pt-2"}>
      <div className="flex items-center justify-between px-2 py-1">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold">
          {icon} {label}
        </h3>
        <Link href={href} className="text-xs font-semibold text-ink hover:underline">
          See all
        </Link>
      </div>
      <div className="flex flex-col">{children}</div>
    </div>
  );
}

type Industry = { news: NewsItem[]; deals: NewsItem[]; events: NewsItem[]; peerpopDeals: PeerpopDeal[]; now: number };

function Head() {
  return (
    <div className="flex items-center justify-between px-2">
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-ink">
          <Newspaper size={15} />
        </span>
        Creator Industry
      </h2>
    </div>
  );
}

/** Laptop: all three parts visible, 2 items each. */
export function CreatorIndustry({ news, deals, events, peerpopDeals, now }: Industry) {
  return (
    <section className="card flex flex-col gap-2 p-3">
      <Head />
      <Part first icon={<Newspaper size={15} />} label="Industry News" href="/news?tab=news">
        {news.slice(0, 2).map((n) => <NewsRow key={n.id} item={n} now={now} />)}
      </Part>
      <Part icon={<BadgeIndianRupee size={15} />} label="Brand Deals" href="/news?tab=deals">
        {peerpopDeals.slice(0, 1).map((d) => <PeerpopDealRow key={d.id} deal={d} />)}
        {deals.slice(0, 2 - Math.min(1, peerpopDeals.length)).map((n) => <DealRow key={n.id} item={n} now={now} />)}
      </Part>
      <Part icon={<CalendarDays size={15} />} label="Creator Events" href="/news?tab=events">
        {events.slice(0, 2).map((n) => <EventRow key={n.id} item={n} />)}
      </Part>
    </section>
  );
}

/** Phone: one card with three tabs (News first), 2 items, See all. */
export function CreatorIndustryPhone({ news, now, deals, peerpopDeals }: Industry) {
  return (
    <section className="card flex flex-col gap-2 p-3">
      <div className="flex items-center justify-between pr-2">
        <Head />
        <Link href="/news" className="text-sm font-semibold hover:underline">See all</Link>
      </div>
      <div className="flex gap-1.5 px-2">
        <span className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-brand">News</span>
        <span className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-ink/80">Brand Deals {deals.length + peerpopDeals.length}</span>
        <span className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-ink/80">Events</span>
      </div>
      {news.slice(0, 2).map((n) => <NewsRow key={n.id} item={n} now={now} />)}
    </section>
  );
}

/* ---------- Profile card: 4 professional stats + one suggestion only when needed. ---------- */
export function ProfileStats({ connections, views, portfolio, posts, handle }: { connections: number; views: number; portfolio: number; posts: number; handle: string }) {
  const cell = "flex flex-col-reverse py-2.5 transition-colors hover:bg-sunken";
  return (
    <dl className="grid grid-cols-2 border-t border-line">
      <Link href="/network" className={cell}><dt className="text-xs text-muted">Connections</dt><dd className="text-lg font-semibold tabular-nums">{connections}</dd></Link>
      <Link href="/profile-views" className={`${cell} border-l border-line`}><dt className="flex items-center justify-center gap-1 text-xs text-muted"><Eye size={11} /> Profile views</dt><dd className="text-lg font-semibold tabular-nums">{views}</dd></Link>
      <Link href={`/creators/${handle}#videos`} className={`${cell} border-t border-line`}><dt className="text-xs text-muted">Portfolio items</dt><dd className="text-lg font-semibold tabular-nums">{portfolio}</dd></Link>
      <Link href={`/creators/${handle}`} className={`${cell} border-t border-l border-line`}><dt className="text-xs text-muted">Posts</dt><dd className="text-lg font-semibold tabular-nums">{posts}</dd></Link>
    </dl>
  );
}

export function ProfileTip({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <Link href="/settings/profile" className="flex items-center gap-2 border-t border-line bg-brand/15 px-4 py-2.5 text-left text-sm font-medium transition-colors hover:bg-brand/25">
      <Pencil size={14} className="shrink-0" /> <span className="flex-1">{text}</span> <ArrowRight size={14} />
    </Link>
  );
}

/* ---------- Opportunities: Collabs | Brand Collabs tabs at the top of the old Collabs page. ---------- */
export function OpportunitiesTabs({ brandCount }: { brandCount: number }) {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">Opportunities</h1>
      <nav className="tabs w-full border border-line bg-card!">
        <span className="tab flex flex-1 items-center justify-center bg-brand font-semibold text-ink">Creator collabs</span>
        <span className="tab flex flex-1 items-center justify-center gap-1.5">
          Brand collabs
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-xs font-bold text-brand">{brandCount}</span>
        </span>
      </nav>
    </div>
  );
}
