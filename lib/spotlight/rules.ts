/** Peerpop Spotlight rules shared by the admin page, publishing, the badge and the Story card. */

export type SpotlightPlatform = "instagram" | "youtube";

export const RECENT_DAYS = 60;
export const PIN_DAYS = 7;
const DAY = 86400000;

export const PLATFORM_LABEL: Record<SpotlightPlatform, string> = { instagram: "Instagram", youtube: "YouTube" };
export const AUDIENCE_WORD: Record<SpotlightPlatform, string> = { instagram: "followers", youtube: "subscribers" };

/** 102000 → "102K", 97900 → "97.9K". Null when there's no count. */
export function shortCount(n: number | null | undefined) {
  if (n === null || n === undefined || !Number.isFinite(n) || n <= 0) return null;
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

/** "102K Instagram followers", or null without a count. */
export function audienceLine(platform: SpotlightPlatform, n: number | null | undefined) {
  const s = shortCount(n);
  return s ? `${s} ${PLATFORM_LABEL[platform]} ${AUDIENCE_WORD[platform]}` : null;
}

/** "10 Dec 2026" in India time. */
export function spotlightDate(iso: string | null | undefined) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(iso));
}

/** Days since the creator's latest active Spotlight, if it was within the last 60 days. */
export function recentSpotlightDays(awardedAt: (string | null)[], now: number) {
  const recent = awardedAt
    .filter((d): d is string => !!d)
    .map((d) => Math.floor((now - Date.parse(d)) / DAY))
    .filter((days) => days >= 0 && days < RECENT_DAYS);
  return recent.length ? Math.min(...recent) : null;
}

/** The two times our daily timers run, in India time: 11:30 AM (06:00 UTC) and 7:30 PM (14:00 UTC). */
export const SLOTS = { morning: "06:00", evening: "14:00" } as const;
export type Slot = keyof typeof SLOTS;

/** A scheduled publish time from a date (yyyy-mm-dd, India date) and a slot. Null if the date is invalid. */
export function slotTime(date: string, slot: Slot) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const t = Date.parse(`${date}T${SLOTS[slot]}:00Z`);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

/** The feed post's text. The creators show as cards under it. */
export function postBody(e: { title: string; description: string; edition?: number | null; category?: string; tagline?: string }) {
  const lines = e.edition
    ? [`✨ PEERPOP SPOTLIGHT · Edition ${editionLabel(e.edition)}: ${e.category ?? e.title}`, ...(e.tagline?.trim() ? ["", e.tagline.trim()] : [])]
    : [`✨ PEERPOP SPOTLIGHT: ${e.title}`];
  if (e.description.trim()) lines.push("", e.description.trim());
  lines.push("", "Discover their work and connect with them. Your spotlight could be next.", "", "– Team Peerpop");
  return lines.join("\n");
}

/** First name for the email greeting. */
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || "there";
}

/** "Peerpop Spotlight – Instagram Creators" → "Instagram Creators", since the Spotlight name is already shown above it. */
export function shortTitle(title: string) {
  return title.replace(/^\s*peerpop spotlight\s*[–—:-]\s*/i, "").trim() || title;
}

/** 1 → "001". Editions are numbered in order and never reused. */
export function editionLabel(n: number | null | undefined) {
  return n ? String(n).padStart(3, "0") : "";
}

/** The weekly editions' default bells (the admin can change them per edition). */
export const EDITION_BELL_FEATURED = "You are in the Spotlight! Your creativity has been recognised by Peerpop. This week, we celebrate you.";
export function editionBellEveryone(count: number) {
  const words = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const n = words[count] ?? String(count);
  const minds = count === 1 ? "one incredible creative mind" : `${n} incredible creative minds`;
  return `Meet the people behind the frames. This week's Peerpop Spotlight celebrates ${minds}. Discover their work and connect with them.`;
}

/** Ready-made craft names for the edition form ("Video Editors" etc.). Free text is fine too. */
export const EDITION_CATEGORIES = [
  "Video Editors",
  "Photographers",
  "Scriptwriters",
  "Videographers",
  "Voiceover Artists",
  "Animators",
  "Actors",
  "Anchors",
  "Choreographers",
  "Storytellers",
] as const;

/** The intro shown in an edition: what the admin wrote, else the start of the creator's bio. */
export function editionIntro(intro: string | null | undefined, bio: string | null | undefined, max = 220) {
  const text = (intro?.trim() || bio?.trim() || "").replace(/\s+/g, " ");
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).replace(/[,.;:–-]+$/, "")}…`;
}

/** An edition with no single theme: the post reads "Celebrating our Creators". */
export const NO_THEME = "Creators";
