// The fixed shape of a collab post: what kind of collab, on which platform, with whom, where and when.
// Keep the values in sync with the checks in the 20261205000000_collab_structure migration.
import { NICHES, SKILLS, labelFor } from "@/lib/catalog";

export const COLLAB_TYPES = [
  ["ig_collab", "Instagram Collab post", "🤝", "One reel, posted on both profiles"],
  ["shoutout_swap", "Shoutout swap", "🔁", "You mention me, I mention you"],
  ["shoot_together", "Shoot together", "🎬", "Meet up and make a video"],
  ["guest", "Guest appearance", "🎙️", "Be in my video or podcast"],
  ["giveaway", "Giveaway together", "🎁", "One giveaway on both pages"],
  ["trend", "Trend / challenge", "🔥", "Do a trend together"],
  ["helper", "Need a helper", "🛠️", "Editor, photographer, writer…"],
] as const;

export const PLATFORMS = [
  ["instagram", "Instagram"],
  ["youtube", "YouTube"],
  ["both", "Instagram + YouTube"],
] as const;

// Follower ranges first (Insta or YouTube), then the two catch-alls.
export const PARTNER_SIZES = [
  ["0_1k", "0–1K"],
  ["1k_5k", "1K–5K"],
  ["5k_10k", "5K–10K"],
  ["10k_25k", "10K–25K"],
  ["25k_50k", "25K–50K"],
  ["50k_1l", "50K–1L"],
  ["1l_5l", "1L–5L"],
  ["5l_plus", "5L+"],
  ["similar", "Similar to mine"],
  ["any", "Any"],
] as const;

export const PARTNER_GENDERS = [
  ["male", "Male"],
  ["female", "Female"],
  ["any", "No preference"],
] as const;

export const TIMINGS = [
  ["this_week", "This week"],
  ["this_month", "This month"],
  ["flexible", "Flexible"],
] as const;

export type CollabType = (typeof COLLAB_TYPES)[number][0];
export type Platform = (typeof PLATFORMS)[number][0];
export type PartnerSize = (typeof PARTNER_SIZES)[number][0];
export type PartnerGender = (typeof PARTNER_GENDERS)[number][0];
export type Timing = (typeof TIMINGS)[number][0];

export const MAX_PARTNER_NICHES = 3;
export const IDEA_MAX = 200;

export function collabTypeOf(v: string | null | undefined) {
  return COLLAB_TYPES.find(([k]) => k === v) ?? null;
}

/** "Instagram Collab post", for the black tag on a card (shown with the Peerpop collab icon, no emoji). */
export function typeTag(v: string | null | undefined) {
  return collabTypeOf(v)?.[1] ?? null;
}

// What the title says after "for …", per type.
const FOR: Record<CollabType, string> = {
  ig_collab: "one Collab reel",
  shoutout_swap: "a shoutout swap",
  shoot_together: "a shoot together",
  guest: "a guest appearance",
  giveaway: "a giveaway together",
  trend: "a trend together",
  helper: "",
};

function orList(words: string[]) {
  if (words.length <= 1) return words[0] ?? "";
  return `${words.slice(0, -1).join(", ")} or ${words[words.length - 1]}`;
}

/**
 * The title every structured collab gets, so all cards read the same way:
 * "Looking for a Food or Travel creator for one Collab reel", "Looking for an editor for my Food videos".
 */
export function collabTitle(type: CollabType, niches: string[], roles: string[]) {
  // "Other" says nothing to the reader, so it is left out ("Looking for a creator…", not "an Other creator").
  const n = orList(niches.filter((v) => v !== "other").map((v) => labelFor(NICHES, v)));
  if (type === "helper") {
    const who = orList(roles.map((r) => labelFor(SKILLS, r).toLowerCase())) || "helper";
    const a = /^[aeiou]/i.test(who) ? "an" : "a";
    return `Looking for ${a} ${who}${n ? ` for my ${n} content` : ""}`.slice(0, 120);
  }
  const who = n ? `${n} creator` : "creator";
  const a = /^[aeiou]/i.test(who) ? "an" : "a";
  return `Looking for ${a} ${who} for ${FOR[type]}`.slice(0, 120);
}
