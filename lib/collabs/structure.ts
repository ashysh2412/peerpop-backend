// The fixed shape of a collab post: what kind of collab, on which platform, with whom, where and when.
// Keep the values in sync with the checks in the 20261205000000_collab_structure migration.
import { NICHES, SKILLS, labelFor } from "@/lib/catalog";

export const COLLAB_TYPES = [
  ["ig_collab", "Instagram Collab post", "🤝", "Ek reel, dono profiles pe"],
  ["shoutout_swap", "Shoutout swap", "🔁", "Tum mujhe mention karo, main tumhe"],
  ["shoot_together", "Shoot together", "🎬", "Milke ek video shoot karo"],
  ["guest", "Guest appearance", "🎙️", "Mere video ya podcast mein aao"],
  ["giveaway", "Giveaway together", "🎁", "Ek giveaway, dono pages pe"],
  ["trend", "Trend / challenge", "🔥", "Ek trend saath mein karo"],
  ["helper", "Need a helper", "🛠️", "Editor, photographer, writer chahiye"],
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
  ["similar", "Mere jitne"],
  ["any", "Koi bhi"],
] as const;

export const PARTNER_GENDERS = [
  ["male", "Male"],
  ["female", "Female"],
  ["any", "Dono chalega"],
] as const;

export const TIMINGS = [
  ["this_week", "Is hafte"],
  ["this_month", "Is mahine"],
  ["flexible", "Kabhi bhi"],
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

/** "Instagram Collab post" with its emoji, for the black tag on a card. */
export function typeTag(v: string | null | undefined) {
  const t = collabTypeOf(v);
  return t ? `${t[2]} ${t[1]}` : null;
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
  const n = orList(niches.map((v) => labelFor(NICHES, v)));
  if (type === "helper") {
    const who = orList(roles.map((r) => labelFor(SKILLS, r).toLowerCase())) || "helper";
    const a = /^[aeiou]/i.test(who) ? "an" : "a";
    return `Looking for ${a} ${who}${n ? ` for my ${n} content` : ""}`.slice(0, 120);
  }
  const who = n ? `${n} creator` : "creator";
  const a = /^[aeiou]/i.test(who) ? "an" : "a";
  return `Looking for ${a} ${who} for ${FOR[type]}`.slice(0, 120);
}
