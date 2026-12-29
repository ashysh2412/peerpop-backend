// Brand / agency accounts. Keep these lists in step with the checks in
// supabase/migrations/20261215000000_organisation_accounts.sql.

export const ORG_TYPES = [
  ["brand", "Brand", "We promote our own products"],
  ["agency", "Agency", "We run campaigns for brands"],
] as const;
export type OrgType = (typeof ORG_TYPES)[number][0];

export const INDUSTRIES = [
  ["fashion", "Fashion & apparel"],
  ["beauty", "Beauty & personal care"],
  ["food", "Food & drinks"],
  ["fitness", "Health & fitness"],
  ["tech", "Tech & gadgets"],
  ["travel", "Travel & hospitality"],
  ["education", "Education"],
  ["finance", "Finance"],
  ["home", "Home & lifestyle"],
  ["entertainment", "Entertainment & media"],
  ["gaming", "Gaming"],
  ["auto", "Auto"],
  ["marketing", "Marketing & advertising"],
  ["other", "Other"],
] as const;

export function isOrgType(v: unknown): v is OrgType {
  return v === "brand" || v === "agency";
}

export function orgTypeLabel(t: string | null) {
  // A brand/agency that hasn't added its details yet hasn't said which it is.
  if (t === null) return "Brand / Agency";
  return t === "agency" ? "Agency" : "Brand";
}

/** "https://acme.in" from "acme.in" or "www.acme.in/"; null when it doesn't look like a web address. */
export function cleanWebsite(raw: string): string | null {
  let v = raw.trim();
  if (!v) return null;
  if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
  try {
    const u = new URL(v);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".") || /\s/.test(v)) return null;
    const out = u.toString().replace(/\/$/, "");
    return out.length <= 200 ? out : null;
  } catch {
    return null;
  }
}

/** "acmefoods" from "@acmefoods", "instagram.com/acmefoods/" or a full profile link; null when it isn't a valid handle. */
export function cleanInstagram(raw: string): string | null {
  let v = raw.trim();
  if (!v) return null;
  const fromUrl = v.match(/instagram\.com\/([A-Za-z0-9._]+)/i);
  if (fromUrl) v = fromUrl[1];
  v = v.replace(/^@/, "").replace(/\/+$/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(v) ? v : null;
}

/** Where an ad link came from (utm_source etc.), kept short and plain. */
export function cleanSource(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim().slice(0, 100);
  return v && /^[\w .:/+-]+$/.test(v) ? v : null;
}
