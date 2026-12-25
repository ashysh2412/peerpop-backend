import { ArrowRight, CalendarDays, Newspaper } from "lucide-react";
import Link from "next/link";
import { getWebsiteNews } from "@/lib/website/news";
import type { NewsItem } from "@/lib/news/rules";

const BG = ["bg-pop-yellow", "bg-pop-sky", "bg-pop-mint", "bg-pop-pink"];

function day(date: string | null) {
  if (!date) return null;
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}

function meta(item: NewsItem) {
  if (item.kind === "event") {
    const from = day(item.item_date);
    const to = item.end_date && item.end_date !== item.item_date ? day(item.end_date) : null;
    return [item.place, to ? `${from} – ${to}` : from].filter(Boolean).join(" · ");
  }
  return [item.tag, day(item.item_date ?? item.published_at?.slice(0, 10) ?? null)].filter(Boolean).join(" · ");
}

/**
 * "Stay in the know" on the homepage: a few real, published Creator News items (news and events),
 * each opening /news. Hidden when nothing is published.
 */
export async function WebsiteNews() {
  const items = await getWebsiteNews(4);
  if (items.length === 0) return null;
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20 sm:py-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-3">
          <p className="font-hand text-2xl font-bold text-brand-ink">creator news and events</p>
          <h2 className="text-[38px] leading-[1.05] font-bold tracking-[-0.035em] sm:text-[52px]">Stay ahead of what&apos;s happening.</h2>
          <p className="max-w-md text-[17px] leading-[1.6] text-muted sm:text-lg">Instagram and YouTube updates, creator stories and events, every day.</p>
        </div>
        <Link href="/news" className="btn btn-lg border-2 border-ink bg-card shadow-[3px_3px_0_var(--ink)] transition hover:rotate-2">
          See all news <ArrowRight size={18} />
        </Link>
      </div>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
        {items.map((item, i) => (
          <li key={item.id}>
            <Link
              href="/news"
              className="flex h-full items-start gap-4 rounded-2xl border-2 border-ink bg-card p-5 shadow-[4px_4px_0_var(--ink)] transition hover:-translate-y-0.5"
            >
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink ${BG[i % BG.length]}`}>
                {item.kind === "event" ? <CalendarDays size={20} /> : <Newspaper size={20} />}
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-xs font-semibold text-muted">{item.kind === "event" ? "Event" : "News"}</span>
                <span className="text-[17px] leading-snug font-semibold tracking-[-0.01em]">{item.title}</span>
                {meta(item) && <span className="text-sm text-muted">{meta(item)}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
