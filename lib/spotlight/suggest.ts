/**
 * Picks the creators for the weekly Spotlight draft that is prepared every Wednesday.
 * The admin always checks the draft and presses Publish; nothing here sends anything.
 */

import type { SpotlightPlatform } from "./rules";

export const SUGGEST_COUNT = 4;

export type SuggestPool = {
  user_id: string;
  /** Main craft or niche, used to keep the four different from each other. */
  kind: string | null;
  city: string | null;
  platform: SpotlightPlatform;
  followers: number;
  /** YouTube-verified, or the admin checked the typed number (Admin → Check followers). */
  verified: boolean;
  shortlisted: boolean;
  /** Ever in a published Spotlight before. */
  featuredBefore: boolean;
  /** In a Spotlight within the last 60 days. */
  featuredRecently: boolean;
};

/**
 * Shortlist first, then verified counts, then typed counts; biggest audience first in each group.
 * Never-featured creators come before anyone featured before, and nobody from the last 60 days.
 * First only different crafts and cities, then anyone never featured, then anyone, so it still fills up.
 */
export function pickSuggestions(pool: SuggestPool[], count = SUGGEST_COUNT): SuggestPool[] {
  const rank = (c: SuggestPool) => [c.featuredBefore ? 1 : 0, c.shortlisted ? 0 : 1, c.verified ? 0 : 1, -c.followers];
  const ordered = pool
    .filter((c) => !c.featuredRecently && c.followers > 0)
    .sort((a, b) => {
      const ra = rank(a);
      const rb = rank(b);
      for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] - rb[i];
      return a.user_id.localeCompare(b.user_id);
    });
  const out: SuggestPool[] = [];
  const kinds = new Set<string>();
  const cities = new Set<string>();
  const take = (ok: (c: SuggestPool) => boolean) => {
    for (const c of ordered) {
      if (out.length >= count) return;
      if (out.includes(c) || !ok(c)) continue;
      out.push(c);
      if (c.kind) kinds.add(c.kind);
      if (c.city) cities.add(c.city);
    }
  };
  // 1. Never featured, each a different craft and city. 2. Never featured. 3. Anyone left.
  take((c) => !c.featuredBefore && !(c.kind && kinds.has(c.kind)) && !(c.city && cities.has(c.city)));
  take((c) => !c.featuredBefore);
  take(() => true);
  return out;
}

/** True on Wednesday in India time. */
export function isWednesdayIST(now: number) {
  return new Date(now + 5.5 * 3600000).getUTCDay() === 3;
}
