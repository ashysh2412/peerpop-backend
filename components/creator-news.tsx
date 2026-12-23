import { ArrowUpRight, BadgeIndianRupee, CalendarDays, MapPin, Newspaper } from "lucide-react";
import Link from "next/link";
import { type NewsItem, dateBox, dateRange, shortDate } from "@/lib/news/rules";

/** Small coloured label: YouTube red, Instagram pink, brand deals black and yellow, the rest soft yellow. */
function Tag({ item }: { item: NewsItem }) {
  if (item.kind === "deal") {
    return (
      <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-brand">
        Brand deal{item.tag ? ` · ${item.tag}` : ""}
      </span>
    );
  }
  const tag = item.tag ?? "News";
  const color = /youtube/i.test(tag) ? "bg-[#ffe1e1] text-[#b4231a]" : /instagram/i.test(tag) ? "bg-[#fbe3f3] text-[#a3237a]" : "bg-tint-1 text-ink";
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${color}`}>{tag}</span>;
}

function DateBox({ date }: { date: string | null }) {
  const { day, month } = dateBox(date);
  return (
    <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-ink text-brand">
      <span className="text-base leading-none font-bold">{day}</span>
      <span className="text-[9px] font-bold tracking-wide">{month}</span>
    </span>
  );
}

function place(e: NewsItem) {
  return [e.place, dateRange(e.item_date, e.end_date)].filter(Boolean).join(", ");
}

function EventRow({ e }: { e: NewsItem }) {
  return (
    <Link href="/news#events" className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-sunken">
      <DateBox date={e.item_date} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{e.title}</span>
        <span className="flex items-center gap-1 truncate text-xs text-muted">
          <MapPin size={11} className="shrink-0" /> {place(e)}
        </span>
      </span>
    </Link>
  );
}

function Heading({ fresh, size = "sm" }: { fresh: number; size?: "sm" | "base" }) {
  return (
    <h2 className={`flex items-center gap-2 font-semibold ${size === "sm" ? "text-sm" : "text-base"}`}>
      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand text-ink">
        <Newspaper size={14} />
      </span>
      Creator News
      {fresh > 0 && <span className="rounded-full bg-ink px-1.5 text-[10px] font-bold text-brand">{Math.min(fresh, 9)} NEW</span>}
    </h2>
  );
}

type Props = { news: NewsItem[]; events: NewsItem[]; deals: NewsItem[]; fresh: number; now: number };

/** News first, with the newest brand deal slotted in second. */
function headlines({ news, deals }: Pick<Props, "news" | "deals">, n: number) {
  const list = [...news.slice(0, 1), ...deals.slice(0, 1), ...news.slice(1)];
  return list.slice(0, n);
}

/** Laptop: a box at the top of Home's right-hand column. Renders nothing when there's nothing current. */
export function NewsRail(props: Props) {
  const top = headlines(props, 2);
  const events = props.events.slice(0, 2);
  if (top.length === 0 && events.length === 0) return null;
  return (
    <section className="card flex flex-col gap-2 p-4">
      <div className="flex items-center justify-between">
        <Heading fresh={props.fresh} />
        <Link href="/news" className="text-xs font-semibold text-brand-ink hover:underline">
          See all
        </Link>
      </div>
      {top.length > 0 && (
        <ul className="-mx-2 flex flex-col">
          {top.map((n) => (
            <li key={n.id}>
              <Link href={`/news#${n.id}`} className="flex flex-col gap-1 rounded-xl p-2 transition hover:bg-sunken">
                <span className="flex items-center gap-2 text-[11px] text-muted">
                  <Tag item={n} /> {shortDate(n.item_date, props.now)}
                </span>
                <span className="text-sm leading-snug font-semibold">{n.title}</span>
                <span className="text-xs text-muted">Source: {n.source_name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {events.length > 0 && (
        <>
          <h3 className={`flex items-center gap-1.5 text-xs font-semibold text-muted ${top.length ? "border-t border-line pt-3" : ""}`}>
            <CalendarDays size={13} /> Upcoming events
          </h3>
          <div className="-mx-2 flex flex-col">
            {events.map((e) => (
              <EventRow key={e.id} e={e} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/** Phones: one swipeable row of headlines, then a small "Upcoming events" box, in the feed. */
export function NewsStrip(props: Props) {
  const top = headlines(props, 6);
  const events = props.events.slice(0, 2);
  if (top.length === 0 && events.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-1">
        <Heading fresh={props.fresh} />
        <Link href="/news" className="text-sm font-semibold text-brand-ink">
          See all
        </Link>
      </div>
      {top.length > 0 && (
        <div className="-mr-4 flex snap-x gap-3 overflow-x-auto pr-4 pb-1 [scrollbar-width:none]">
          {top.map((n) => (
            <Link key={n.id} href={`/news#${n.id}`} className="card flex w-[230px] shrink-0 snap-start flex-col gap-1.5 p-3">
              <span className="flex items-center gap-2 text-[11px] text-muted">
                <Tag item={n} /> {shortDate(n.item_date, props.now)}
              </span>
              <span className="line-clamp-3 text-sm leading-snug font-semibold">{n.title}</span>
              <span className="mt-auto text-[11px] text-muted">{n.source_name}</span>
            </Link>
          ))}
        </div>
      )}
      {events.length > 0 && (
        <div className="card flex flex-col p-2">
          <div className="flex items-center justify-between px-2 pt-1">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold">
              <CalendarDays size={15} /> Upcoming events
            </h3>
            <Link href="/news#events" className="text-xs font-semibold text-brand-ink">
              See all
            </Link>
          </div>
          {events.map((e) => (
            <EventRow key={e.id} e={e} />
          ))}
        </div>
      )}
    </section>
  );
}

function ReadLink({ item, label }: { item: NewsItem; label: string }) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="flex w-fit items-center gap-1 text-sm font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4"
    >
      {label} <ArrowUpRight size={14} />
    </a>
  );
}

function host(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** The full /news page: events, brand deals, then news, each with a summary and a link to the source. */
export function NewsList({ news, events, deals, now }: Omit<Props, "fresh">) {
  const empty = news.length + events.length + deals.length === 0;
  return (
    <div className="flex flex-col gap-3">
      <div className="card flex items-center gap-3 p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-ink">
          <Newspaper size={20} />
        </span>
        <div className="min-w-0">
          <h1 className="text-lg font-semibold">Creator News</h1>
          <p className="text-xs text-muted">Instagram and YouTube changes, creator stories, events and brand deals. New every day.</p>
        </div>
      </div>
      {empty && <p className="empty">Fresh news is on its way. Check back tomorrow.</p>}

      {events.length > 0 && (
        <>
          <h2 id="events" className="mt-2 flex scroll-mt-24 items-center gap-2 px-1 text-sm font-semibold">
            <CalendarDays size={16} /> Upcoming events
          </h2>
          {events.map((e) => (
            <article key={e.id} id={e.id} className="card flex scroll-mt-24 gap-3 p-4">
              <DateBox date={e.item_date} />
              <div className="flex min-w-0 flex-col gap-1">
                <h3 className="font-semibold">{e.title}</h3>
                <p className="flex items-center gap-1 text-xs text-muted">
                  <MapPin size={12} className="shrink-0" /> {place(e)}
                </p>
                {e.summary && <p className="text-sm text-muted">{e.summary}</p>}
                <ReadLink item={e} label={`Official page: ${host(e.url)}`} />
              </div>
            </article>
          ))}
        </>
      )}

      {deals.length > 0 && (
        <>
          <h2 id="deals" className="mt-2 flex scroll-mt-24 items-center gap-2 px-1 text-sm font-semibold">
            <BadgeIndianRupee size={16} /> Brand deals
          </h2>
          {deals.map((d) => (
            <article key={d.id} id={d.id} className="card flex scroll-mt-24 flex-col gap-2 p-4">
              <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <Tag item={d} />
                {d.place && (
                  <span className="flex items-center gap-1">
                    <MapPin size={11} /> {d.place}
                  </span>
                )}
                {d.end_date && <span>Apply by {shortDate(d.end_date, now)}</span>}
              </span>
              <h3 className="text-base leading-snug font-semibold">{d.title}</h3>
              {d.summary && <p className="text-sm text-muted">{d.summary}</p>}
              <ReadLink item={d} label={`See it on ${d.source_name}`} />
            </article>
          ))}
          <p className="px-1 text-xs text-muted">Brand deals are posted by others. Peerpop hasn&apos;t checked these brands, so apply on their own page and never pay to apply.</p>
        </>
      )}

      {news.length > 0 && (
        <>
          <h2 id="latest" className="mt-2 flex scroll-mt-24 items-center gap-2 px-1 text-sm font-semibold">
            <Newspaper size={16} /> Latest news
          </h2>
          {news.map((n) => (
            <article key={n.id} id={n.id} className="card flex scroll-mt-24 flex-col gap-2 p-4">
              <span className="flex items-center gap-2 text-xs text-muted">
                <Tag item={n} /> {shortDate(n.item_date, now)}
              </span>
              <h3 className="text-base leading-snug font-semibold">{n.title}</h3>
              {n.summary && <p className="text-sm text-muted">{n.summary}</p>}
              <ReadLink item={n} label={`Read on ${n.source_name}`} />
            </article>
          ))}
        </>
      )}
      {!empty && <p className="text-center text-xs text-muted">Summaries by Team Peerpop. Full stories are on the source sites.</p>}
    </div>
  );
}
