import "server-only";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

export type Organisation = {
  user_id: string;
  /** From SQL 46 these five are empty until the brand adds its details (asked before its first brand collab). */
  org_type: "brand" | "agency" | null;
  org_name: string | null;
  contact_name: string | null;
  industry: string | null;
  city_slug: string | null;
  website_url: string | null;
  instagram_handle: string | null;
  created_at: string;
  /** From SQL 36: the brand's web name (/b/<handle>), logo, about and more links. Null until it's run. */
  handle: string | null;
  logo_path: string | null;
  about: string | null;
  youtube_url: string | null;
  linkedin_url: string | null;
};

const BASE = "user_id, org_type, org_name, contact_name, industry, city_slug, website_url, instagram_handle, created_at";
const COLUMNS = `${BASE}, handle, logo_path, about, youtube_url, linkedin_url`;
const NO_PROFILE = { handle: null, logo_path: null, about: null, youtube_url: null, linkedin_url: null };

/** Has this brand/agency added its company details yet? Needed before posting a brand collab. */
export function hasOrgDetails(org: Pick<Organisation, "org_type" | "org_name" | "contact_name" | "industry" | "city_slug">) {
  return !!(org.org_type && org.org_name && org.contact_name && org.industry && org.city_slug);
}

/** The signed-in person's brand/agency row, or null for creators (and before SQL 30 is run). */
export async function getOwnOrganisation(supabase: Client, userId: string): Promise<Organisation | null> {
  const { data, error } = await supabase.from("organisation_profiles").select(COLUMNS).eq("user_id", userId).maybeSingle();
  if (!error) return (data as Organisation | null) ?? null;
  // Before SQL 36 the profile columns don't exist yet: still recognise the brand.
  const old = await supabase.from("organisation_profiles").select(BASE).eq("user_id", userId).maybeSingle();
  if (old.error || !old.data) return null;
  return { ...(old.data as Omit<Organisation, keyof typeof NO_PROFILE>), ...NO_PROFILE };
}

export type BrandPage = Omit<Organisation, "contact_name"> & { open_collabs: number };

/** A brand's public page by its web name, for anyone signed in. Null when there's no such brand. */
export async function getBrandPage(supabase: Client, handle: string): Promise<BrandPage | null> {
  if (!/^[a-z0-9]{3,30}$/i.test(handle)) return null;
  const { data, error } = await supabase.rpc("brand_public_profile", { p_handle: handle });
  if (error || !data?.length) return null;
  const row = data[0] as BrandPage;
  return { ...row, open_collabs: Number(row.open_collabs) };
}

export type BrandFace = { user_id: string; handle: string | null; logo_path: string | null };

/** Web name and logo for each brand, so brand collab cards can link to the brand's page. */
export async function getBrandFaces(supabase: Client, ids: string[]): Promise<Map<string, BrandFace>> {
  if (!ids.length) return new Map();
  const { data, error } = await supabase.rpc("brand_faces", { p_ids: [...new Set(ids)] });
  if (error || !data) return new Map();
  return new Map((data as BrandFace[]).map((f) => [f.user_id, f]));
}
