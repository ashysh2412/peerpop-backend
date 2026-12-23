import { ArrowUpRight, BadgeIndianRupee, CalendarDays, Newspaper } from "lucide-react";
import type { ReactNode } from "react";
import { InstagramIcon, YouTubeIcon } from "./brand-icons";
import Link from "next/link";
import { type NewsItem, dateBox, dateRange, shortDate } from "@/lib/news/rules";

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
  if (item.kind === "deal") return [item.tag, item.place, item.end_date ? `apply by ${shortDate(item.end_date, now)}` : null].filter(Boolean).join(" · ");
  return [item.tag, shortDate(item.item_date, now)].filter(Boolean).join(" · ");
}

/** One row: square on the left, grey line, title (2 lines max), source. */
function Row({ item, now }: { item: NewsItem; now: number }) {
  return (
    <Link href={`/news#${item.id}`} className="flex items-start gap-3 rounded-xl p-2 transition hover:bg-sunken">
      <Lead item={item} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs text-muted">{meta(item, now)}</span>
        <span className="line-clamp-2 text-sm leading-snug font-semibold">{item.title}</span>
        <span className="block truncate text-xs text-muted">{item.kind === "event" ? "Official page" : item.source_name}</span>
      </span>
    </Link>
  );
}

function Part({ icon, label, href, first, children }: { icon: ReactNode; label: string; href: string; first?: boolean; children: ReactNode }) {
  return (
    <div className={first ? "" : "border-t border-line pt-2"}>
      <div className="flex items-center justify-between px-2 py-1">
        <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-muted uppercase">
          {icon} {label}
        </h3>
        <Link href={href} className="text-xs font-semibold text-brand-ink hover:underline">
          More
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
    news.length > 0 && { key: "news", icon: <Newspaper size={13} />, label: "News", href: "/news#latest", items: news.slice(0, n) },
    deals.length > 0 && { key: "deals", icon: <BadgeIndianRupee size={13} />, label: "Brand deals", href: "/news#deals", items: deals.slice(0, 1) },
    events.length > 0 && { key: "events", icon: <CalendarDays size={13} />, label: "Events", href: "/news#events", items: events.slice(0, n) },
  ].filter((p) => !!p);
  if (parts.length === 0) return null;
  return (
    <section className="card flex flex-col gap-1 p-2">
      <div className="flex items-center justify-between px-2 pt-2 pb-1">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand text-ink">
            <Newspaper size={14} />
          </span>
          Creator News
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
        <p className="text-xs text-muted">{meta(item, now)}</p>
        <h3 className="text-base leading-snug font-semibold">{item.title}</h3>
        {item.summary && <p className="text-sm text-muted">{item.summary}</p>}
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="mt-1 flex w-fit items-center gap-1 text-sm font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4"
        >
          {link} <ArrowUpRight size={14} />
        </a>
      </div>
    </article>
  );
}

function Section({ id, icon, label, children }: { id: string; icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 id={id} className="mt-3 flex scroll-mt-24 items-center gap-2 border-b border-line px-1 pb-2 text-sm font-bold tracking-wide text-muted uppercase">
        {icon} {label}
      </h2>
      {children}
    </section>
  );
}

/** The full /news page: news, brand deals and events in three labelled parts, every card the same shape. */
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
          <p className="text-xs text-muted">Instagram and YouTube changes, creator stories, brand deals and events. New every day.</p>
        </div>
      </div>
      {empty && <p className="empty">Fresh news is on its way. Check back tomorrow.</p>}
      {news.length > 0 && (
        <Section id="latest" icon={<Newspaper size={15} />} label="News">
          {news.map((n) => (
            <Card key={n.id} item={n} now={now} link={`Read on ${n.source_name}`} />
          ))}
        </Section>
      )}
      {deals.length > 0 && (
        <Section id="deals" icon={<BadgeIndianRupee size={15} />} label="Brand deals">
          {deals.map((d) => (
            <Card key={d.id} item={d} now={now} link={`See it on ${d.source_name}`} />
          ))}
          <p className="px-1 text-xs text-muted">Brand deals are posted by others. Peerpop hasn&apos;t checked these brands, so apply on their own page and never pay to apply.</p>
        </Section>
      )}
      {events.length > 0 && (
        <Section id="events" icon={<CalendarDays size={15} />} label="Events">
          {events.map((e) => (
            <Card key={e.id} item={e} now={now} link={`Official page: ${host(e.url)}`} />
          ))}
        </Section>
      )}
      {!empty && <p className="mt-2 text-center text-xs text-muted">Summaries by Team Peerpop. Full stories are on the source sites.</p>}
    </div>
  );
}
