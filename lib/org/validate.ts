import { CITIES } from "@/lib/catalog";
import { INDUSTRIES, cleanInstagram, cleanWebsite, isOrgType, type OrgType } from "./catalog";

export type OrgDetails = {
  org_type: OrgType;
  org_name: string;
  contact_name: string;
  industry: string;
  city_slug: string;
  website_url: string | null;
  instagram_handle: string | null;
};

export type OrgForm = Record<"org_type" | "org_name" | "contact_name" | "industry" | "city_slug" | "website" | "instagram", string>;

const cities = new Set<string>(CITIES.map(([slug]) => slug));
const industries = new Set<string>(INDUSTRIES.map(([slug]) => slug));
const name = (v: string) => v.trim().replace(/\s+/g, " ");

/** Checks the registration form the same way in the browser and on the server. Returns the clean row or the first problem, in plain words. */
export function validateOrg(form: OrgForm): { ok: true; value: OrgDetails } | { ok: false; field: keyof OrgForm; error: string } {
  if (!isOrgType(form.org_type)) return { ok: false, field: "org_type", error: "Pick Brand or Agency." };
  const org_name = name(form.org_name);
  if (org_name.length < 2 || org_name.length > 80) return { ok: false, field: "org_name", error: `Add your ${form.org_type === "agency" ? "agency" : "brand"} name.` };
  const contact_name = name(form.contact_name);
  if (contact_name.length < 2 || contact_name.length > 80) return { ok: false, field: "contact_name", error: "Add your name." };
  if (!industries.has(form.industry)) return { ok: false, field: "industry", error: "Pick your industry." };
  if (!cities.has(form.city_slug)) return { ok: false, field: "city_slug", error: "Pick your city." };
  const website_url = form.website.trim() ? cleanWebsite(form.website) : null;
  if (form.website.trim() && !website_url) return { ok: false, field: "website", error: "That website doesn't look right. Try like yourbrand.com" };
  const instagram_handle = form.instagram.trim() ? cleanInstagram(form.instagram) : null;
  if (form.instagram.trim() && !instagram_handle) return { ok: false, field: "instagram", error: "That Instagram doesn't look right. Try like @yourbrand" };
  if (!website_url && !instagram_handle) return { ok: false, field: "website", error: "Add your website or Instagram (at least one)." };
  return { ok: true, value: { org_type: form.org_type, org_name, contact_name, industry: form.industry, city_slug: form.city_slug, website_url, instagram_handle } };
}
