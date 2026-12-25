import { ArrowUpRight, BadgeIndianRupee, CalendarDays, Newspaper } from "lucide-react";
import type { ReactNode } from "react";
import { InstagramIcon, YouTubeIcon } from "./brand-icons";
import Link from "next/link";
import { type NewsItem, countFresh, dateBox, dateRange, isNew, shortDate } from "@/lib/news/rules";

/** The square on the left of every row: a date for events, ₹ for brand deals, the platform for news. Same size everywhere. */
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
  if (item.kind === "deal") {
    return (
      <span className={`${box} bg-brand text-ink`}>
        <BadgeIndianRupee size={20} />
      </span>
    );
  }
  const tag = item.tag ?? "";
  return (
    <span className={`${box} bg-sunken text-ink`}>
      {/youtube/i.test(tag) ? <YouTubeIcon size={20} color /> : /instagram/i.test(tag) ? <InstagramIcon size={20} /> : <Newspaper size={19} />}
    </span>
  );
}

/** The small grey line above each title: what it is and when. One style for all three kinds. */
function meta(item: NewsItem, now: number) {
  if (item.kind === "event") return [item.place, dateRange(item.item_date, item.end_date)].filter(Boolean).join(" · ");
  // The pay type (Paid, Barter, Commission) has its own mark on the row, so it isn't repeated here.
  if (item.kind === "deal") return [item.place, item.end_date ? `apply by ${shortDate(item.end_date, now)}` : null].filter(Boolean).join(" · ");
  return [item.tag, shortDate(item.item_date, now)].filter(Boolean).join(" · ");
}

/**
 * Brand deal marks: "On Peerpop" (black and yellow) for deals brands posted on Peerpop, "External" for
 * outside ones, then the pay type as the brand or source states it.
 */
export function DealMarks({ tag, onPeerpop }: { tag: string | null; onPeerpop?: boolean }) {
  return (
    <>
      {onPeerpop ? (
        <span className="shrink-0 rounded-full bg-ink px-1.5 py-px text-[10px] font-bold text-brand">On Peerpop</span>
      ) : (
        <span className="shrink-0 rounded-full border border-line px-1.5 py-px text-[10px] font-semibold text-ink/70">External</span>
      )}
      {tag && <span className={`shrink-0 rounded-full px-1.5 py-px text-[10px] font-bold ${/barter/i.test(tag) ? "bg-sunken text-ink" : "bg-brand text-ink"}`}>{tag}</span>}
    </>
  );
}

/** Small yellow "New" tag for items published in the last 24 hours. */
function NewTag({ item, now }: { item: NewsItem; now: number }) {
  if (!isNew(item, now)) return null;
  return <span className="shrink-0 rounded-full bg-ink px-1.5 py-px text-[10px] font-bold text-brand">New</span>;
}

/** One row: square on the left, grey line, title (2 lines max), source. */
function Row({ item, now }: { item: NewsItem; now: number }) {
  return (
    <Link href={item.on_peerpop ? item.url : `/news#${item.id}`} className="flex items-start gap-3 rounded-xl p-2 transition hover:bg-sunken">
      <Lead item={item} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 truncate text-xs text-muted">
          <NewTag item={item} now={now} />
          {item.kind === "deal" && <DealMarks tag={item.tag} onPeerpop={item.on_peerpop} />}
          <span className="truncate">{meta(item, now)}</span>
        </span>
        <span className="line-clamp-2 text-sm leading-snug font-semibold">{item.title}</span>
        <span className="block truncate text-xs text-muted">{item.on_peerpop ? `Posted on Peerpop by ${item.source_name}` : `Source: ${item.source_name}`}</span>
      </span>
    </Link>
  );
}

function Part({ icon, label, href, first, children }: { icon: ReactNode; label: string; href: string; first?: boolean; children: ReactNode }) {
  return (
    <div className={first ? "" : "border-t border-line pt-2"}>
      <div className="flex items-center justify-between px-2 py-1">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
          {icon} {label}
        </h3>
        <Link href={href} className="text-xs font-semibold text-brand-ink hover:underline">
          See all
        </Link>
      </div>
      <div className="flex flex-col">{children}</div>
    </div>
  );
}

type Props = { news: NewsItem[]; events: NewsItem[]; deals: NewsItem[]; fresh: number; now: number };

/**
 * Home: one card in three labelled parts (News, Brand deals, Events), every row the same shape.
 * Laptops: top of the right-hand column. Phones: under the composer. Renders nothing when there's nothing current.
 */
export function NewsBox({ news, events, deals, fresh, now, phone }: Props & { phone?: boolean }) {
  // Phones keep it short (one of each), so the feed isn't pushed far down.
  const n = phone ? 1 : 2;
  const parts = [
    news.length > 0 && { key: "news", icon: <Newspaper size={15} />, label: "Industry News", href: "/news?show=news", items: news.slice(0, n) },
    deals.length > 0 && { key: "deals", icon: <BadgeIndianRupee size={15} />, label: "Brand Deals", href: "/news?show=deals", items: deals.slice(0, n) },
    events.length > 0 && { key: "events", icon: <CalendarDays size={15} />, label: "Events", href: "/news?show=events", items: events.slice(0, n) },
  ].filter((p) => !!p);
  if (parts.length === 0) return null;
  return (
    <section className="card flex flex-col gap-1 p-2">
      <div className="flex items-center justify-between px-2 pt-2 pb-1">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand text-ink">
            <Newspaper size={14} />
          </span>
          Creator Industry
          {fresh > 0 && <span className="rounded-full bg-ink px-1.5 text-[10px] font-bold text-brand">{Math.min(fresh, 9)} NEW</span>}
        </h2>
        <Link href="/news" className="text-xs font-semibold text-brand-ink hover:underline">
          See all
        </Link>
      </div>
      {parts.map((p, i) => (
        <Part key={p.key} icon={p.icon} label={p.label} href={p.href} first={i === 0}>
          {p.items.map((item) => (
            <Row key={item.id} item={item} now={now} />
          ))}
        </Part>
      ))}
    </section>
  );
}

function host(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function Card({ item, now, link }: { item: NewsItem; now: number; link: string }) {
  return (
    <article id={item.id} className="card flex scroll-mt-24 gap-3 p-4">
      <Lead item={item} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <NewTag item={item} now={now} />
          {item.kind === "deal" && <DealMarks tag={item.tag} onPeerpop={item.on_peerpop} />}
          <span>{meta(item, now)}</span>
        </p>
        <h3 className="text-base leading-snug font-semibold">{item.title}</h3>
        {item.summary && <p className="text-sm text-muted">{item.summary}</p>}
        {item.on_peerpop ? (
          <Link href={item.url} className="mt-1 flex w-fit items-center gap-1 text-sm font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">
            {link} <ArrowUpRight size={14} />
          </Link>
        ) : (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="mt-1 flex w-fit items-center gap-1 text-sm font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4"
        >
          {link} <ArrowUpRight size={14} />
        </a>
        )}
      </div>
    </article>
  );
}

function Section({ id, icon, label, children }: { id: string; icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 id={id} className="mt-3 flex scroll-mt-24 items-center gap-2 border-b border-line px-1 pb-2 text-base font-semibold text-ink">
        {icon} {label}
      </h2>
      {children}
    </section>
  );
}

/** The full /news page: news, brand deals and events in three labelled parts, every card the same shape. */
export type NewsPart = "news" | "deals" | "events";

export function NewsList({
  news: allNews,
  events: allEvents,
  deals: allDeals,
  past = [],
  now,
  only,
}: Omit<Props, "fresh"> & { past?: NewsItem[]; only?: NewsPart | null }) {
  // One part only (from Home's News / Brand Deals / Events shortcuts), or all three.
  const news = !only || only === "news" ? allNews : [];
  const deals = !only || only === "deals" ? allDeals : [];
  const events = !only || only === "events" ? allEvents : [];
  const empty = news.length + events.length + deals.length === 0;
  return (
    <div className="flex flex-col gap-3">
      <div className="card flex items-center gap-3 p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-ink">
          <Newspaper size={20} />
        </span>
        <div className="min-w-0">
          <h1 className="text-lg font-semibold">Creator Industry</h1>
          <p className="text-xs text-muted">Instagram and YouTube changes, creator stories, brand deals and events. New every day.</p>
        </div>
      </div>
      <nav aria-label="Show" className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
        {(
          [
            [null, "All"],
            ["news", "News"],
            ["deals", "Brand Deals"],
            ["events", "Events"],
          ] as const
        ).map(([key, label]) => (
          <Link
            key={label}
            href={key ? `/news?show=${key}` : "/news"}
            aria-current={(only ?? null) === key ? "page" : undefined}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${(only ?? null) === key ? "border-ink bg-ink text-brand" : "border-line bg-card text-ink/80 hover:bg-sunken"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      {empty && <p className="empty">{only === "events" ? "No upcoming events right now. Check back soon." : only === "deals" ? "No open brand deals right now. Check back soon." : "Fresh news is on its way. Check back tomorrow."}</p>}
      {news.length > 0 && (
        <Section id="latest" icon={<Newspaper size={15} />} label="News">
          {news.map((n) => (
            <Card key={n.id} item={n} now={now} link={`Read on ${n.source_name}`} />
          ))}
        </Section>
      )}
      {deals.length > 0 && (
        <Section id="deals" icon={<BadgeIndianRupee size={15} />} label="Brand Deals">
          {deals.map((d) => (
            <Card key={d.id} item={d} now={now} link={d.on_peerpop ? "See it and say I'm in" : `See it on ${d.source_name}`} />
          ))}
          <Link href="/brands" className="card flex items-center justify-between gap-3 p-4 text-sm font-semibold hover:bg-sunken">
            All Brand Deals posted on Peerpop <ArrowUpRight size={15} />
          </Link>
          {deals.some((d) => !d.on_peerpop) && (
            <p className="px-1 text-xs text-muted">External brand deals are posted by others. Peerpop hasn&apos;t checked these brands, so apply on their own page and never pay to apply.</p>
          )}
        </Section>
      )}
      {events.length > 0 && (
        <Section id="events" icon={<CalendarDays size={15} />} label="Events">
          {events.map((e) => (
            <Card key={e.id} item={e} now={now} link={`Official page: ${host(e.url)}`} />
          ))}
        </Section>
      )}
      {/* Finished events are archived here (Events view only), never shown as upcoming. */}
      {only === "events" && past.length > 0 && (
        <section className="flex flex-col gap-1" aria-labelledby="past-events">
          <h2 id="past-events" className="mt-3 border-b border-line px-1 pb-2 text-sm font-semibold text-muted">
            Past events
          </h2>
          <ul className="flex flex-col divide-y divide-line">
            {past.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 px-1 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block truncate text-ink/80">{e.title}</span>
                  <span className="block truncate text-xs text-muted">
                    {[dateRange(e.item_date, e.end_date), e.place].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <a href={e.url} target="_blank" rel="noopener noreferrer nofollow" className="shrink-0 text-xs font-semibold text-muted hover:text-ink">
                  {host(e.url)} <ArrowUpRight size={12} className="inline" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!empty && <p className="mt-2 text-center text-xs text-muted">Summaries by Team Peerpop. Full stories are on the source sites.</p>}
    </div>
  );
}

/**
 * Phones: three compact shortcuts right under the header, each opening its part of /news.
 * Counts are items published since this browser last opened /news; a part with nothing new still opens the page.
 */
export function IndustryShortcuts({ news, deals, events, seen, now }: { news: NewsItem[]; deals: NewsItem[]; events: NewsItem[]; seen?: string; now: number }) {
  // Only what's new since this browser last opened Creator Industry, not every current item.
  const items = [
    { href: "/news?show=news", icon: <Newspaper size={16} />, label: "News", n: countFresh(news, seen, now) },
    { href: "/news?show=deals", icon: <BadgeIndianRupee size={16} />, label: "Brand Deals", n: countFresh(deals, seen, now) },
    { href: "/news?show=events", icon: <CalendarDays size={16} />, label: "Events", n: countFresh(events, seen, now) },
  ];
  return (
    <nav aria-label="Creator Industry" className="grid grid-cols-3 gap-2">
      {items.map((i) => (
        <Link key={i.href} href={i.href} className="relative flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border border-line bg-card px-1.5 py-2.5 text-[13px] font-semibold whitespace-nowrap shadow-sm transition hover:bg-sunken">
          <span className="shrink-0 text-ink">{i.icon}</span>
          {i.label}
          {i.n > 0 && (
            <span className="absolute -top-1.5 -right-1 min-w-5 rounded-full bg-ink px-1.5 text-center text-[11px] leading-5 font-bold text-brand tabular-nums ring-2 ring-surface">{i.n}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
