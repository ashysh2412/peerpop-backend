// Does a member fit what a collab poster asked for? Pure, so it is easy to test, and
// kept in step with notify_on_collab_post() in the 20261208000000_collab_fit_alerts migration.
import type { PartnerSize } from "./structure";

export type FitPost = {
  author_id: string;
  collab_type: string | null;
  city_slug: string | null;
  niches: string[];
  roles_needed: string[];
  partner_size: PartnerSize | null;
};

export type FitMember = {
  user_id: string;
  city_slug: string | null;
  niches: string[];
  skills: string[];
  /** Biggest Instagram/YouTube follower count, 0 or null when unknown. */
  followers: number | null;
};

const BANDS: Partial<Record<PartnerSize, [number, number]>> = {
  "0_1k": [1, 1_000],
  "1k_5k": [1_000, 5_000],
  "5k_10k": [5_000, 10_000],
  "10k_25k": [10_000, 25_000],
  "25k_50k": [25_000, 50_000],
  "50k_1l": [50_000, 100_000],
  "1l_5l": [100_000, 500_000],
  "5l_plus": [500_000, Number.POSITIVE_INFINITY],
};

/** "Similar to mine" = within 3x either way, the same rule Jodis use. */
export const SIMILAR_RATIO = 3;

function sizeFits(size: PartnerSize | null, mine: number, authorFollowers: number | null) {
  if (!size || size === "any") return true;
  if (!mine) return false;
  if (size === "similar") {
    if (!authorFollowers) return true;
    return mine * SIMILAR_RATIO >= authorFollowers && mine <= authorFollowers * SIMILAR_RATIO;
  }
  const band = BANDS[size];
  return !band || (mine >= band[0] && mine < band[1]);
}

/**
 * True when the member matches the collab: only structured collabs (old free-text posts never match),
 * never your own, same city when the poster chose one, the right niche (or skill for "Need a helper"),
 * and a follower count in the asked range. Gender is not checked: profiles don't record it.
 */
export function fitsCollab(post: FitPost, me: FitMember, authorFollowers: number | null) {
  if (!post.collab_type || post.author_id === me.user_id) return false;
  if (post.city_slug && post.city_slug !== me.city_slug) return false;
  if (post.collab_type === "helper") {
    return post.roles_needed.length === 0 || post.roles_needed.some((r) => me.skills.includes(r));
  }
  if (me.niches.length === 0) return false;
  if (post.niches.length > 0 && !post.niches.some((n) => me.niches.includes(n))) return false;
  return sizeFits(post.partner_size, me.followers ?? 0, authorFollowers);
}
