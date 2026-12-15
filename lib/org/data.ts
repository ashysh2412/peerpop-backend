import "server-only";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

export type Organisation = {
  user_id: string;
  org_type: "brand" | "agency";
  org_name: string;
  contact_name: string;
  industry: string;
  city_slug: string;
  website_url: string | null;
  instagram_handle: string | null;
  created_at: string;
};

const COLUMNS = "user_id, org_type, org_name, contact_name, industry, city_slug, website_url, instagram_handle, created_at";

/** The signed-in person's brand/agency row, or null for creators (and before SQL 30 is run). */
export async function getOwnOrganisation(supabase: Client, userId: string): Promise<Organisation | null> {
  const { data, error } = await supabase.from("organisation_profiles").select(COLUMNS).eq("user_id", userId).maybeSingle();
  if (error) return null;
  return (data as Organisation | null) ?? null;
}
