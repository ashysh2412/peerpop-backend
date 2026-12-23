// What a creator says they're open to (profile settings, SQL 41). Only ever what they ticked:
// the old "Open to collab" box was ticked by default, so it is not carried over.

export const AVAILABILITY = [
  ["networking", "Open to networking"],
  ["opportunities", "Open to opportunities"],
  ["collaborations", "Open to collaborations"],
  ["freelance", "Available for freelance work"],
] as const;

export type Availability = (typeof AVAILABILITY)[number][0];

/** Cards show at most two, so they don't fill up with badges. The rest is on the profile. */
export const CARD_MAX = 2;

/** Short card wording, in the order above. Unknown values are dropped. */
export function availabilityLabels(values: readonly string[] | null | undefined, max: number = AVAILABILITY.length): string[] {
  const set = new Set(values ?? []);
  return AVAILABILITY.filter(([v]) => set.has(v))
    .map(([, t]) => t)
    .slice(0, max);
}
