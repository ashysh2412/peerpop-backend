/** Creator News: which items show where. Pure helpers, so they can be tested. */

export type NewsKind = "news" | "event" | "deal";

export type NewsItem = {
  id: string;
  kind: NewsKind;
  status?: "draft" | "published" | "hidden";
  title: string;
  summary: string;
  tag: string | null;
  source_name: string;
  url: string;
  /** news: the story's date. event: first day. deal: when it was posted. */
  item_date: string | null;
  /** event: last day. deal: last day to apply. */
  end_date: string | null;
  city_slug: string | null;
  place: string | null;
  published_at: string | null;
  created_at?: string;
  added_by?: "admin" | "daily";
  /** A brand deal posted on Peerpop itself (not from the daily helper): marked "On Peerpop", opens /brands. */
  on_peerpop?: boolean;
};

/** News leaves the Home box after 14 days. The weekly email looks back 60 days. */
export const HOME_NEWS_DAYS = 14;
export const PAGE_NEWS_DAYS = 60;
/** /news keeps every older story (owner, 25 Dec: older news stays), newest on top. */
export const ALL_NEWS_DAYS = 36_500;
/** A brand deal with no last date to apply shows for 14 days after it was posted. */
export const DEAL_DAYS = 14;
/** The cookie that remembers when someone last opened /news, for the "NEW" count. */
export const SEEN_COOKIE = "pp_news_seen";

const DAY = 86_400_000;

/** Today's date in India (YYYY-MM-DD), since events and deadlines are Indian dates. */
export function indiaToday(now: number) {
  return new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10);
}

function addDays(date: string, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}

/** When the item is last worth showing, or null for "no end" (plain news ages by its publish date instead). */
export function lastDay(item: Pick<NewsItem, "kind" | "item_date" | "end_date" | "published_at">) {
  if (item.kind === "event") return item.end_date ?? item.item_date;
  if (item.kind === "deal") {
    if (item.end_date) return item.end_date;
    const from = item.item_date ?? item.published_at?.slice(0, 10);
    return from ? addDays(from, DEAL_DAYS) : null;
  }
  return null;
}

/** Still current: events not over, deals still open, news newer than `newsDays`. */
export function isCurrent(item: NewsItem, now: number, newsDays: number) {
  const today = indiaToday(now);
  if (item.kind === "news") {
    const when = item.item_date ?? item.published_at?.slice(0, 10);
    return !when || when >= addDays(today, -newsDays);
  }
  const end = lastDay(item);
  return !end || end >= today;
}

/** Events soonest first, with the member's own city (then online) ahead of the rest. */
export function sortEvents(items: NewsItem[], city: string | null) {
  const rank = (e: NewsItem) => (city && e.city_slug === city ? 0 : e.place?.toLowerCase() === "online" ? 1 : 2);
  return [...items].sort((a, b) => rank(a) - rank(b) || (a.item_date ?? "9").localeCompare(b.item_date ?? "9"));
}

/** The Indian calendar day something was published on (YYYY-MM-DD), or "" if never. */
function publishedDay(i: NewsItem) {
  return i.published_at ? indiaToday(Date.parse(i.published_at)) : "";
}

/**
 * Latest published first (owner, 25 Dec: today's items must be on top), so Home looks fresh every
 * morning. Items published the same day go by the story's own date, newest first.
 */
export function sortNewest(items: NewsItem[]) {
  const key = (i: NewsItem) => `${publishedDay(i)}|${i.item_date ?? ""}|${i.published_at ?? ""}`;
  return [...items].sort((a, b) => key(b).localeCompare(key(a)));
}

/** Published in the last 24 hours: gets a small "New" tag. */
export function isNew(item: NewsItem, now: number) {
  return !!item.published_at && now - Date.parse(item.published_at) < DAY;
}

/** How many news items and deals came out since the member last opened /news (no cookie: the last 3 days). */
export function countNew(items: NewsItem[], seen: string | undefined, now: number) {
  const since = seen && !Number.isNaN(Date.parse(seen)) ? Date.parse(seen) : now - 3 * DAY;
  return items.filter((i) => i.kind !== "event" && i.published_at && Date.parse(i.published_at) > since).length;
}

/** Per shortcut: items published since the member last opened Creator Industry (no cookie: the last 3 days). */
export function countFresh(items: NewsItem[], seen: string | undefined, now: number) {
  const since = seen && !Number.isNaN(Date.parse(seen)) ? Date.parse(seen) : now - 3 * DAY;
  return items.filter((i) => i.published_at && Date.parse(i.published_at) > since).length;
}

/** Events that ended in the last `days` days, most recent first: kept on /news as "Past events". */
export function pastEvents(items: NewsItem[], now: number, days = PAGE_NEWS_DAYS) {
  const today = indiaToday(now);
  const from = addDays(today, -days);
  return items
    .filter((i) => i.kind === "event")
    .filter((i) => {
      const end = lastDay(i);
      return !!end && end < today && end >= from;
    })
    .sort((a, b) => (lastDay(b) ?? "").localeCompare(lastDay(a) ?? ""));
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "11 Dec", or "11 Dec 2025" when it's not this year. */
export function shortDate(date: string | null, now: number) {
  if (!date) return "";
  const [y, m, d] = date.split("-").map(Number);
  const label = `${d} ${MONTHS[m - 1]}`;
  return String(y) === indiaToday(now).slice(0, 4) ? label : `${label} ${y}`;
}

/** The day and month for an event's date box. */
export function dateBox(date: string | null) {
  if (!date) return { day: "?", month: "" };
  const [, m, d] = date.split("-").map(Number);
  return { day: String(d), month: MONTHS[m - 1].toUpperCase() };
}

/** "8-10 Jan", "21 Jan" or "30 Jan - 2 Feb". */
export function dateRange(start: string | null, end: string | null) {
  if (!start) return "";
  const a = dateBox(start);
  if (!end || end === start) return `${a.day} ${MONTHS[Number(start.slice(5, 7)) - 1]}`;
  const b = dateBox(end);
  const am = MONTHS[Number(start.slice(5, 7)) - 1];
  const bm = MONTHS[Number(end.slice(5, 7)) - 1];
  return am === bm ? `${a.day}-${b.day} ${am}` : `${a.day} ${am} - ${b.day} ${bm}`;
}
