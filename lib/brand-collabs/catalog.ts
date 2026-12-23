// Brand collabs: what a brand/agency asks for. Keep in step with the checks in
// supabase/migrations/20261216000000_brand_collabs.sql (SQL 33).
import { CITIES, NICHES, labelFor } from "@/lib/catalog";
import { PARTNER_SIZES } from "@/lib/collabs/structure";
import { type Pay, payLabel, validatePay } from "@/lib/pay/pay";

/** Follower ranges a brand can ask for: the creator collab ranges, without "Similar to mine". */
export const BRAND_FOLLOWERS = PARTNER_SIZES.filter(([v]) => v !== "similar").map(([v, t]) => [v, v === "any" ? "Any size" : t] as const);

export const REQUIREMENT_MIN = 5;
export const REQUIREMENT_MAX = 200;
export const BRAND_MESSAGE_MAX = 2000;

export type BrandCollabInput = { requirement: string; city_slug: string | null; niche: string | null; followers: string } & Pay;

type Result = { ok: true; value: BrandCollabInput } | { ok: false; errors: Record<string, string> };

/** Checks and tidies the "Post a brand collab" form. Empty city or niche = any. */
export function validateBrandCollab(raw: { requirement?: unknown; city?: unknown; niche?: unknown; followers?: unknown; pay_type?: unknown; pay_amount?: unknown }): Result {
  const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const requirement = s(raw.requirement).replace(/\s+/g, " ");
  const city = s(raw.city);
  const niche = s(raw.niche);
  const followers = s(raw.followers) || "any";
  const errors: Record<string, string> = {};
  if (requirement.length < REQUIREMENT_MIN) errors.requirement = "Write what you need, like \"Unboxing reels for our new phone\".";
  else if (requirement.length > REQUIREMENT_MAX) errors.requirement = `Keep it under ${REQUIREMENT_MAX} characters.`;
  if (city && city !== "any" && !CITIES.some(([v]) => v === city)) errors.city = "Pick a city from the list.";
  if (niche && niche !== "any" && !NICHES.some(([v]) => v === niche)) errors.niche = "Pick a niche from the list.";
  if (!BRAND_FOLLOWERS.some(([v]) => v === followers)) errors.followers = "Pick a range from the list.";
  // New brand deals must say how creators are paid.
  const pay = validatePay({ type: raw.pay_type, amount: raw.pay_amount }, true);
  if (!pay.ok) Object.assign(errors, pay.errors);
  if (Object.keys(errors).length || !pay.ok) return { ok: false, errors };
  return {
    ok: true,
    value: { requirement, city_slug: city && city !== "any" ? city : null, niche: niche && niche !== "any" ? niche : null, followers, ...pay.value },
  };
}

/** The rows under a brand deal: Compensation, City, Niche, Followers. */
export function brandCollabFacts(c: { city_slug: string | null; niche: string | null; followers: string } & Partial<Pay>): [string, string][] {
  return [
    ["Compensation", payLabel(c, "Not specified")],
    ["City", c.city_slug ? labelFor(CITIES, c.city_slug) : "Anywhere in India"],
    ["Niche", c.niche ? labelFor(NICHES, c.niche) : "Any niche"],
    ["Followers", labelFor(BRAND_FOLLOWERS, c.followers)],
  ];
}
