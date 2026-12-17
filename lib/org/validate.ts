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

export type BrandProfileForm = Record<"org_name" | "industry" | "city_slug" | "website" | "instagram" | "youtube" | "linkedin" | "about", string>;
export type BrandProfile = Pick<OrgDetails, "org_name" | "industry" | "city_slug" | "website_url" | "instagram_handle"> & {
  youtube_url: string | null;
  linkedin_url: string | null;
  about: string | null;
};

export const ABOUT_MAX = 600;

/** "https://youtube.com/@acme" from "youtube.com/@acme"; null when it isn't a YouTube link. */
export function cleanYouTube(raw: string): string | null {
  const v = cleanWebsite(raw);
  if (!v) return null;
  return /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\/\S+$/i.test(v.replace(/^http:/i, "https:")) ? v.replace(/^http:/i, "https:") : null;
}

/** "https://linkedin.com/company/acme" from "linkedin.com/company/acme"; null when it isn't a LinkedIn link. */
export function cleanLinkedIn(raw: string): string | null {
  const v = cleanWebsite(raw);
  if (!v) return null;
  const s = v.replace(/^http:/i, "https:");
  return /^https:\/\/([a-z]+\.)?linkedin\.com\/\S+$/i.test(s) ? s : null;
}

/** Checks the brand profile form (Edit profile) the same way in the browser and on the server. */
export function validateBrandProfile(form: BrandProfileForm): { ok: true; value: BrandProfile } | { ok: false; field: keyof BrandProfileForm; error: string } {
  const org_name = name(form.org_name);
  if (org_name.length < 2 || org_name.length > 80) return { ok: false, field: "org_name", error: "Add your name (2 to 80 letters)." };
  if (!industries.has(form.industry)) return { ok: false, field: "industry", error: "Pick your industry." };
  if (!cities.has(form.city_slug)) return { ok: false, field: "city_slug", error: "Pick your city." };
  const website_url = form.website.trim() ? cleanWebsite(form.website) : null;
  if (form.website.trim() && !website_url) return { ok: false, field: "website", error: "That website doesn't look right. Try like yourbrand.com" };
  const instagram_handle = form.instagram.trim() ? cleanInstagram(form.instagram) : null;
  if (form.instagram.trim() && !instagram_handle) return { ok: false, field: "instagram", error: "That Instagram doesn't look right. Try like @yourbrand" };
  if (!website_url && !instagram_handle) return { ok: false, field: "website", error: "Keep your website or Instagram (at least one)." };
  const youtube_url = form.youtube.trim() ? cleanYouTube(form.youtube) : null;
  if (form.youtube.trim() && !youtube_url) return { ok: false, field: "youtube", error: "That YouTube link doesn't look right. Try like youtube.com/@yourbrand" };
  const linkedin_url = form.linkedin.trim() ? cleanLinkedIn(form.linkedin) : null;
  if (form.linkedin.trim() && !linkedin_url) return { ok: false, field: "linkedin", error: "That LinkedIn link doesn't look right. Try like linkedin.com/company/yourbrand" };
  const about = form.about.trim().replace(/\n{3,}/g, "\n\n") || null;
  if (about && about.length > ABOUT_MAX) return { ok: false, field: "about", error: `Keep it under ${ABOUT_MAX} letters.` };
  return { ok: true, value: { org_name, industry: form.industry, city_slug: form.city_slug, website_url, instagram_handle, youtube_url, linkedin_url, about } };
}
