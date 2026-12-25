import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { type NewsItem, PAGE_NEWS_DAYS, isCurrent, pastEvents, sortEvents, sortNewest } from "./rules";

type Client = Awaited<ReturnType<typeof createClient>>;

const COLUMNS = "id, kind, title, summary, tag, source_name, url, item_date, end_date, city_slug, place, published_at";

/** Only current items in news/events/deals: expired deals and finished events never show as open. */
export type NewsBundle = { news: NewsItem[]; events: NewsItem[]; deals: NewsItem[]; past: NewsItem[] };

const EMPTY: NewsBundle = { news: [], events: [], deals: [], past: [] };

/**
 * Published Creator News that is still current, for Home and /news. Anyone can read published items.
 * If SQL 40 hasn't been run yet, this quietly returns nothing, so Home never breaks.
 */
export async function getCreatorNews(supabase: Client, now: number, city: string | null, newsDays = PAGE_NEWS_DAYS, pastLimit = 10): Promise<NewsBundle> {
  const { data, error } = await supabase
    .from("creator_news")
    .select(COLUMNS)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(1000);
  if (error || !data) return EMPTY;
  const current = (data as NewsItem[]).filter((i) => isCurrent(i, now, newsDays));
  return {
    news: sortNewest(current.filter((i) => i.kind === "news")),
    events: sortEvents(
      current.filter((i) => i.kind === "event"),
      city,
    ),
    deals: sortNewest(current.filter((i) => i.kind === "deal")),
    past: pastEvents(data as NewsItem[], now, newsDays).slice(0, pastLimit),
  };
}
