import { CITIES, NICHES } from "@/lib/catalog";
import type { CollabReadyStep } from "./ready-steps";

/** Reads "12000", "12K", "1.2L" or "1.5M" as a number. */
export function parseFollowerCount(raw: string): number | null {
  const s = raw.trim().replace(/,/g, "").toLowerCase();
  const m = s.match(/^(\d+(?:\.\d+)?)\s*(k|l|lakh|m)?$/);
  if (!m) return null;
  const mult = m[2] === "k" ? 1e3 : m[2] === "l" || m[2] === "lakh" ? 1e5 : m[2] === "m" ? 1e6 : 1;
  const n = Math.round(Number(m[1]) * mult);
  return n > 0 && n <= 1e9 ? n : null;
}

/** "instagram.com/riya.eats/", "@riya.eats" or "riya.eats" → "riya.eats". */
export function instagramUsername(raw: string): string | null {
  const u = raw
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(u) ? u : null;
}

export type ProfileBits = { city: string | null; niche: string | null; instagram: string | null; followers: number | null };

/** The popup's profile details: only the steps still missing are required. */
export function readProfileBits(form: FormData, gaps: readonly CollabReadyStep[]): { ok: true; data: ProfileBits } | { ok: false; errors: Record<string, string> } {
  const get = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v.trim() : "";
  };
  const errors: Record<string, string> = {};
  const data: ProfileBits = { city: null, niche: null, instagram: null, followers: null };
  if (gaps.includes("City")) {
    const c = get("p_city");
    if (!CITIES.some(([v]) => v === c)) errors.p_city = "Select your city.";
    else data.city = c;
  }
  if (gaps.includes("Niche")) {
    const n = get("p_niche");
    if (!NICHES.some(([v]) => v === n)) errors.p_niche = "Select your niche.";
    else data.niche = n;
  }
  if (gaps.includes("Insta page")) {
    const ig = instagramUsername(get("p_instagram"));
    if (!ig) errors.p_instagram = "Enter your Instagram page link, e.g. instagram.com/yourname";
    else data.instagram = ig;
    const f = parseFollowerCount(get("p_followers"));
    if (!f) errors.p_followers = "Enter your followers as a number, e.g. 12,000 or 12K.";
    else data.followers = f;
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}
