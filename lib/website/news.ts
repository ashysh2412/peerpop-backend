import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife } from "next/cache";
import { supabaseEnv } from "@/lib/supabase/env";
import { type NewsItem, PAGE_NEWS_DAYS, isCurrent, sortEvents, sortNewest } from "@/lib/news/rules";

const COLUMNS = "id, kind, title, summary, tag, source_name, url, item_date, end_date, city_slug, place, published_at";

/**
 * A few published Creator News items for the homepage: the newest news and the soonest events, at most `limit`.
 * Same rows anyone can read on /news. Cached for everyone and refreshed every few minutes.
 */
export async function getWebsiteNews(limit: number): Promise<NewsItem[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 600, expire: 3600 });
  try {
    const db = createClient(supabaseEnv().url, supabaseEnv().key, { auth: { persistSession: false } });
    const { data, error } = await db.from("creator_news").select(COLUMNS).eq("status", "published").order("published_at", { ascending: false }).limit(200);
    if (error || !data) return [];
    const now = Date.now();
    const current = (data as NewsItem[]).filter((i) => isCurrent(i, now, PAGE_NEWS_DAYS));
    const news = sortNewest(current.filter((i) => i.kind === "news"));
    const events = sortEvents(
      current.filter((i) => i.kind === "event"),
      null,
    );
    // Half news, half events, topped up from whichever has more.
    const half = Math.ceil(limit / 2);
    const pickEvents = events.slice(0, Math.max(half, limit - news.length));
    const pickNews = news.slice(0, limit - pickEvents.length);
    return [...pickNews, ...pickEvents].slice(0, limit);
  } catch {
    return [];
  }
}
