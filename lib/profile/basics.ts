import { CITIES, NICHES } from "@/lib/catalog";
import { instagramUsername } from "@/lib/collabs/profile-bits";

/**
 * The three details the "Let's find your next collaboration!" popup asks for, in the order it shows them.
 * Pure, so it can be tested.
 */
export const BASICS = ["link", "category", "city"] as const;
export type Basic = (typeof BASICS)[number];

type Account = { platform: string; url?: string | null; handle?: string | null };

/** True when the member has an Instagram or YouTube page saved (a link or a username). */
export function hasSocialLink(accounts: readonly Account[]) {
  return accounts.some((a) => (a.platform === "instagram" || a.platform === "youtube") && !!(a.url?.trim() || a.handle?.trim()));
}

/** Which of the three details are still missing (empty = the popup never shows). */
export function missingBasics(p: { city_slug: string | null; niches: readonly string[] | null }, accounts: readonly Account[]): Basic[] {
  const done: Record<Basic, boolean> = {
    link: hasSocialLink(accounts),
    category: (p.niches?.length ?? 0) > 0,
    city: !!p.city_slug,
  };
  return BASICS.filter((b) => !done[b]);
}

const YT_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com"]);

export type SocialId = { platform: "instagram"; username: string } | { platform: "youtube"; url: string };

/**
 * Reads what a creator typed in "Instagram / YouTube ID": a YouTube channel link
 * (youtube.com/@name, /channel/…, /c/…) or an Instagram username or link.
 * Returns an error message for a YouTube video link or anything unreadable.
 */
export function parseSocialId(raw: string): SocialId | { error: string } {
  const s = raw.trim();
  if (!s) return { error: "Add your Instagram username or YouTube channel link." };
  if (/(^|\/\/|\.)youtu\.be\//i.test(s) || /^(https?:\/\/)?youtu\.be/i.test(s)) {
    return { error: "That's a video link. Paste your channel link, like youtube.com/@yourname." };
  }
  if (/youtube\.com/i.test(s)) {
    try {
      const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
      const path = u.pathname.replace(/\/+$/, "");
      if (!YT_HOSTS.has(u.hostname.toLowerCase()) || !/^\/(@[\w.-]{1,100}|channel\/[\w-]{5,60}|c\/[\w.-]{1,100}|user\/[\w.-]{1,100})$/i.test(path)) {
        return { error: "Paste your channel link, like youtube.com/@yourname." };
      }
      return { platform: "youtube", url: `https://www.youtube.com${path}` };
    } catch {
      return { error: "Paste your channel link, like youtube.com/@yourname." };
    }
  }
  const ig = instagramUsername(s);
  return ig ? { platform: "instagram", username: ig } : { error: "Enter your Instagram username, like @yourname, or a YouTube channel link." };
}

export type BasicsInput = { link: SocialId | null; category: string | null; city: string | null };

/**
 * Reads the popup's form. Only the missing details are read; a field left empty is simply not saved,
 * but at least one has to be filled in. Returns errors by field name.
 */
export function readBasics(form: FormData, missing: readonly Basic[]): { ok: true; data: BasicsInput } | { ok: false; errors: Partial<Record<Basic | "form", string>> } {
  const get = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v.trim() : "";
  };
  const errors: Partial<Record<Basic | "form", string>> = {};
  const data: BasicsInput = { link: null, category: null, city: null };
  if (missing.includes("link") && get("link")) {
    const parsed = parseSocialId(get("link"));
    if ("error" in parsed) errors.link = parsed.error;
    else data.link = parsed;
  }
  if (missing.includes("category") && get("category")) {
    if (NICHES.some(([v]) => v === get("category"))) data.category = get("category");
    else errors.category = "Choose your content category.";
  }
  if (missing.includes("city") && get("city")) {
    if (CITIES.some(([v]) => v === get("city"))) data.city = get("city");
    else errors.city = "Choose your city.";
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  if (!data.link && !data.category && !data.city) return { ok: false, errors: { form: "Fill in at least one detail, or tap Skip for now." } };
  return { ok: true, data };
}
