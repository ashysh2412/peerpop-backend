// Welcome email, profile reminder and weekly Creator Industry email (owner's brief, 24 Dec 2026).
// Pure rules, so they can be tested.
import { NICHES, labelFor } from "@/lib/catalog";
import type { NewsItem } from "@/lib/news/rules";

type NewsBundle = { news: NewsItem[]; deals: NewsItem[]; events: NewsItem[] };

/** off = nothing is sent. test = runs for real, but only for admin and ashysh2412* logins. live = everyone. */
export type Mode = "off" | "test" | "live";
export type LifecycleKind = "welcome" | "reminder" | "weekly";

/** Switches. All three stay on "test" until the owner approves going live. */
export const LIFECYCLE_MODE: Record<LifecycleKind, Mode> = {
  welcome: "test",
  reminder: "test",
  weekly: "test",
};

/** campaign_sends.campaign values. The unique (campaign, member) key is what makes each one send once. */
export const WELCOME_CAMPAIGN = "welcome-email";
export const REMINDER_CAMPAIGN = "profile-reminder";
/** One campaign per week, so the unique key allows at most one weekly email per member per week. */
export const WEEKLY_PREFIX = "industry-weekly-";
export const TEST_PREFIX = "test:";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** No two non-essential emails (welcome, reminder, weekly, admin campaigns) to one member within this. */
export const QUIET_HOURS = 48;
/** The reminder is due 72 hours after sign-up; if it has to wait for the quiet gap, it can wait up to day 7, then it's dropped. */
export const REMINDER_AFTER_HOURS = 72;
export const REMINDER_GIVE_UP_DAYS = 7;
/** New members get no weekly email in their first week: the welcome and reminder come first. */
export const WEEKLY_NEW_MEMBER_DAYS = 7;
/** The weekly email goes on Monday 10:45 AM IST; members held back by the quiet gap get it Tue-Thu instead, else that week is skipped. */
export const WEEKLY_SEND_DAYS = [1, 2, 3, 4];
export const WEEKLY_SEND_HOUR_IST = 10;
/** Too little news that week → no email at all (never an empty or thin digest). */
export const WEEKLY_MIN_ITEMS = 3;

/** Welcome email only for a profile made in the same visit as a fresh sign-up (never for older accounts). */
export function welcomeAllowed(authCreatedAt: string, now: number) {
  return now - Date.parse(authCreatedAt) < 2 * DAY;
}

/** Reminder window: from 72 hours after joining until day 7. */
export function reminderWindow(joinedAt: string, now: number) {
  const age = now - Date.parse(joinedAt);
  return age >= REMINDER_AFTER_HOURS * HOUR && age < REMINDER_GIVE_UP_DAYS * DAY;
}

/** True when a non-essential email went to this member less than 48 hours ago. */
export function inQuietGap(lastNonEssential: string | null | undefined, now: number) {
  return !!lastNonEssential && now - Date.parse(lastNonEssential) < QUIET_HOURS * HOUR;
}

/** India time parts for a moment. */
export function indiaParts(now: number) {
  const d = new Date(now + 5.5 * HOUR);
  return { weekday: d.getUTCDay(), hour: d.getUTCHours(), date: d.toISOString().slice(0, 10) };
}

/** The Monday (India date) of the week `now` falls in, e.g. "2026-12-28". */
export function weekKey(now: number) {
  const { weekday } = indiaParts(now);
  const back = (weekday + 6) % 7;
  return indiaParts(now - back * DAY).date;
}

export function weeklyCampaign(now: number) {
  return `${WEEKLY_PREFIX}${weekKey(now)}`;
}

/** The weekly run sends only on Mon-Thu at 10 AM IST (the hourly job runs at :45). */
export function weeklyRunNow(now: number) {
  const { weekday, hour } = indiaParts(now);
  return WEEKLY_SEND_DAYS.includes(weekday) && hour === WEEKLY_SEND_HOUR_IST;
}

/** "Neha" from "neha sharma"; null when the name doesn't look like a real first name. */
export function firstName(displayName: string | null | undefined): string | null {
  const word = (displayName ?? "").trim().split(/\s+/)[0] ?? "";
  if (word.length < 2 || word.length > 20 || !/^[\p{L}\p{M}]+$/u.test(word)) return null;
  if (/^(new|creator)$/i.test(word)) return null;
  return word.charAt(0).toLocaleUpperCase("en-IN") + word.slice(1);
}

export type Member = { city: string | null; niches: readonly string[]; platforms: readonly string[] };
export type Digest = { news: NewsItem[]; deals: NewsItem[]; events: NewsItem[] };

const words = (s: string) => s.toLowerCase();

/** How well an item fits the member: their niche named in it, their city, their platform's news. */
function fit(item: NewsItem, m: Member) {
  const text = words(`${item.title} ${item.summary} ${item.tag ?? ""}`);
  let score = 0;
  for (const n of m.niches) {
    const label = words(labelFor(NICHES, n)).split(/[ &]+/).filter((w) => w.length > 3);
    if (label.some((w) => text.includes(w))) score += 3;
  }
  if (m.city && item.city_slug === m.city) score += 2;
  if (item.place && /online|india/i.test(item.place)) score += 1;
  for (const p of m.platforms) if (text.includes(p)) score += 1;
  return score;
}

/** Keeps the list's own order (newest / soonest first) among items that fit equally well. */
function best(items: NewsItem[], m: Member, n: number) {
  return items
    .map((item, i) => ({ item, i, s: fit(item, m) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, n)
    .map((x) => x.item);
}

/**
 * This member's weekly email: top 3 news, up to 3 brand deals, up to 2 events. `bundle` holds only
 * current items (deals still open, events not over), so nothing expired can get in; news must be from
 * the last 10 days. Returns null when there's too little to send.
 */
export function pickDigest(bundle: Pick<NewsBundle, "news" | "deals" | "events">, m: Member, now: number, newsDays = 10): Digest | null {
  const cutoff = now - newsDays * DAY;
  const freshNews = bundle.news.filter((i) => Date.parse(i.item_date ?? i.published_at ?? "") >= cutoff || !(i.item_date ?? i.published_at));
  const d = { news: best(freshNews, m, 3), deals: best(bundle.deals, m, 3), events: best(bundle.events, m, 2) };
  const total = d.news.length + d.deals.length + d.events.length;
  return total >= WEEKLY_MIN_ITEMS ? d : null;
}

/** Where each section's links go on Peerpop (existing /news page). */
export const SECTION_PATH = { news: "/news?show=news", deals: "/news?show=deals", events: "/news?show=events", all: "/news" } as const;
export type Section = keyof typeof SECTION_PATH;
export function isSection(s: string | null): s is Section {
  return !!s && s in SECTION_PATH;
}

/** Longest one-line summary the weekly email shows under a headline. */
export const SHORT_LINE_MAX = 90;

/**
 * The weekly email keeps each item short (owner, 24 Dec): only the summary's first sentence, and only when it's
 * short enough. Never a sentence cut halfway: a long first sentence means no line at all (the headline says enough).
 */
export function shortLine(summary: string | null | undefined) {
  const text = (summary ?? "").replace(/\s+/g, " ").trim();
  if (!text) return null;
  // A sentence ends at . ! ? before a space and a capital, number or quote, but not after e.g., i.e., vs., Rs. and the like.
  const ends = /[.!?](?=\s+[A-Z0-9"'₹]|$)/g;
  let first = text;
  for (let m = ends.exec(text); m; m = ends.exec(text)) {
    const before = text.slice(0, m.index + 1);
    if (/(\b(e\.g|i\.e|etc|vs|rs|approx|no|st|dr|mr|mrs|ms)|\b[A-Z])\.$/i.test(before)) continue;
    first = before;
    break;
  }
  return first.length <= SHORT_LINE_MAX ? first : null;
}
