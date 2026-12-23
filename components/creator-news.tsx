import { ArrowUpRight, CalendarDays, ChevronRight, MapPin, Newspaper } from "lucide-react";
import Link from "next/link";

// MOCKUP ONLY (local pictures for the owner). Real items, summarised in our own words, each with its source.
export type NewsItem = { tag: string; date: string; title: string; why: string; source: string; url: string; color: string };

export const NEWS: NewsItem[] = [
  {
    tag: "YouTube",
    date: "11 Dec",
    title: "YouTube wants creators to make shows, not one-off videos",
    why: "At Brandcast Mumbai, YouTube said 86% of Indian viewers it surveyed watch creators' regular series. A weekly format could help you.",
    source: "MediaNews4U",
    url: "https://www.medianews4u.com/youtube-sharpens-india-play-with-120-million-ctv-viewers-700-million-shorts-users-bets-on-creator-led-ips-and-commerce/",
    color: "bg-[#ffe1e1] text-[#b4231a]",
  },
  {
    tag: "Instagram",
    date: "2 Dec",
    title: "Unlabelled realistic AI reels won't be shown to new people",
    why: "Use the AI label on realistic AI content, or the reel stops reaching people who don't follow you.",
    source: "Chatplace",
    url: "https://blog.chatplace.io/en/instagram-update-what-changed/",
    color: "bg-[#fbe3f3] text-[#a3237a]",
  },
  {
    tag: "Creators",
    date: "Nov",
    title: "Pune's Danny Pandit makes the 2026 Creator A-List",
    why: "The Marathi and Hindi sketch creator is one of 15 Indian creators picked by The Hollywood Reporter India.",
    source: "Hollywood Reporter India",
    url: "https://www.hollywoodreporterindia.com/features/insight/creator-a-list-2026-15-indian-content-creators-who-made-a-mark-this-year",
    color: "bg-tint-1 text-ink",
  },
  {
    tag: "YouTube",
    date: "From 1 Feb",
    title: "Shorts money gets harder to earn from 1 February",
    why: "The Shorts earnings pool will need 10 million Shorts views in 90 days. Long videos are not affected.",
    source: "The Tech Outlook",
    url: "https://www.thetechoutlook.com/news/apps/youtube-announces-three-updates-to-the-youtube-partner-programme-will-be-applicable-from-1st-february/",
    color: "bg-[#ffe1e1] text-[#b4231a]",
  },
  {
    tag: "Report",
    date: "Jul",
    title: "2 in 3 Indian creators now come from smaller cities",
    why: "An ISB study counts 4.1 million creators in India, 66% outside the big metros.",
    source: "ISB",
    url: "https://www.isb.edu/news/press-releases/india-s-creator-economy-enters-a-new-phase-as-non-metro-creators-become-the-majority-reveals-isb-hashfame-report",
    color: "bg-tint-2 text-[#0b4a7a]",
  },
];

export type EventItem = { day: string; mon: string; name: string; place: string; what: string; url: string; site: string };
export const EVENTS: EventItem[] = [
  { day: "8", mon: "JAN", name: "1 Billion Followers Summit 2027", place: "Dubai, 8-10 Jan", what: "Big global creator summit. Many Indian creators speak here.", url: "https://www.1billionsummit.com/", site: "1billionsummit.com" },
  { day: "21", mon: "JAN", name: "MAD CON 2027 by Animaker", place: "Bengaluru, 21 Jan", what: "One-day conference on growing a YouTube channel.", url: "https://mad.animaker.com/", site: "mad.animaker.com" },
];

function DateBox({ e }: { e: EventItem }) {
  return (
    <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-ink text-brand">
      <span className="text-base leading-none font-bold">{e.day}</span>
      <span className="text-[9px] font-bold tracking-wide">{e.mon}</span>
    </span>
  );
}

function EventRow({ e }: { e: EventItem }) {
  return (
    <Link href="/news#events" className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-sunken">
      <DateBox e={e} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{e.name}</span>
        <span className="flex items-center gap-1 text-xs text-muted">
          <MapPin size={11} /> {e.place}
        </span>
      </span>
    </Link>
  );
}

function Tag({ item }: { item: NewsItem }) {
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${item.color}`}>{item.tag}</span>;
}

/** Laptop: a box in the right-hand column. */
export function NewsRail() {
  return (
    <section className="card flex flex-col gap-2 p-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand text-ink">
            <Newspaper size={14} />
          </span>
          Creator News
          <span className="rounded-full bg-ink px-1.5 text-[10px] font-bold text-brand">3 NEW</span>
        </h2>
        <Link href="/news" className="text-xs font-semibold text-brand-ink hover:underline">
          See all
        </Link>
      </div>
      <ul className="-mx-2 flex flex-col">
        {NEWS.slice(0, 2).map((n) => (
          <li key={n.title}>
            <Link href="/news" className="flex flex-col gap-1 rounded-xl p-2 transition hover:bg-sunken">
              <span className="flex items-center gap-2 text-[11px] text-muted">
                <Tag item={n} /> {n.date}
              </span>
              <span className="text-sm leading-snug font-semibold">{n.title}</span>
              <span className="text-xs text-muted">Source: {n.source}</span>
            </Link>
          </li>
        ))}
      </ul>
      <h3 className="flex items-center gap-1.5 border-t border-line pt-3 text-xs font-semibold text-muted">
        <CalendarDays size={13} /> Upcoming events
      </h3>
      <div className="-mx-2 flex flex-col">
        {EVENTS.map((e) => (
          <EventRow key={e.name} e={e} />
        ))}
      </div>
      <p className="text-[11px] text-muted">Updated every Monday and Thursday</p>
    </section>
  );
}

/** Phone: one swipeable row of small cards in the feed. */
export function NewsStrip() {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-1">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand text-ink">
            <Newspaper size={14} />
          </span>
          Creator News
          <span className="rounded-full bg-ink px-1.5 text-[10px] font-bold text-brand">3 NEW</span>
        </h2>
        <Link href="/news" className="text-sm font-semibold text-brand-ink">
          See all
        </Link>
      </div>
      <div className="-mr-4 flex snap-x gap-3 overflow-x-auto pr-4 pb-1 [scrollbar-width:none]">
        {NEWS.slice(0, 4).map((n) => (
          <Link key={n.title} href="/news" className="card flex w-[230px] shrink-0 snap-start flex-col gap-1.5 p-3">
            <span className="flex items-center gap-2 text-[11px] text-muted">
              <Tag item={n} /> {n.date}
            </span>
            <span className="line-clamp-3 text-sm leading-snug font-semibold">{n.title}</span>
            <span className="mt-auto text-[11px] text-muted">{n.source}</span>
          </Link>
        ))}
        {EVENTS.map((e) => (
          <Link key={e.name} href="/news#events" className="card flex w-[230px] shrink-0 snap-start flex-col gap-2 p-3">
            <span className="flex items-center gap-2 text-[11px] text-muted">
              <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-brand">Event</span> {e.place}
            </span>
            <span className="flex items-center gap-2.5">
              <DateBox e={e} />
              <span className="line-clamp-3 text-sm leading-snug font-semibold">{e.name}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** The News tab / page: every item with its summary and a link to the source. */
export function NewsList({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="card flex items-center gap-3 p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-ink">
          <Newspaper size={20} />
        </span>
        <div className="min-w-0">
          <h2 className="font-semibold">Creator News</h2>
          <p className="text-xs text-muted">Instagram and YouTube changes, creator stories and events. New every Monday and Thursday.</p>
        </div>
      </div>
      {children}
      <h2 id="events" className="mt-2 flex items-center gap-2 px-1 text-sm font-semibold">
        <CalendarDays size={16} /> Upcoming events
      </h2>
      {EVENTS.map((e) => (
        <article key={e.name} className="card flex gap-3 p-4">
          <DateBox e={e} />
          <div className="flex min-w-0 flex-col gap-1">
            <h3 className="font-semibold">{e.name}</h3>
            <p className="flex items-center gap-1 text-xs text-muted"><MapPin size={12} /> {e.place}</p>
            <p className="text-sm text-muted">{e.what}</p>
            <a href={e.url} className="flex items-center gap-1 text-sm font-semibold underline decoration-brand decoration-2 underline-offset-4">
              Official page: {e.site} <ArrowUpRight size={14} />
            </a>
          </div>
        </article>
      ))}
      <h2 className="mt-2 flex items-center gap-2 px-1 text-sm font-semibold">
        <Newspaper size={16} /> Latest news
      </h2>
      {NEWS.map((n) => (
        <article key={n.title} className="card flex flex-col gap-2 p-4">
          <span className="flex items-center gap-2 text-xs text-muted">
            <Tag item={n} /> {n.date}
          </span>
          <h3 className="text-base leading-snug font-semibold">{n.title}</h3>
          <p className="text-sm text-muted">{n.why}</p>
          <a href={n.url} className="flex items-center gap-1 text-sm font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">
            Read on {n.source} <ArrowUpRight size={14} />
          </a>
        </article>
      ))}
      <p className="flex items-center justify-center gap-1 text-xs text-muted">
        Summaries by Team Peerpop. Full stories on the source sites. <ChevronRight size={12} />
      </p>
    </div>
  );
}
