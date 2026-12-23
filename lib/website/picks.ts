import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { supabaseEnv } from "@/lib/supabase/env";

export const WEBSITE_PICKS_TAG = "website-picks";

export type PickedCreator = {
  user_id: string;
  handle: string;
  display_name: string;
  photo_path: string | null;
  city_slug: string | null;
  niches: string[];
  skills: string[];
  max_followers: number | null;
  max_followers_verified: boolean | null;
};

/**
 * Up to `limit` of the creators the admin picked in Admin → Website creators, biggest audience first.
 * Only fields visitors already see on Find creators. Cached for everyone; changing the picks expires it.
 */
export async function getWebsitePicks(limit: number): Promise<PickedCreator[]> {
  "use cache";
  cacheTag(WEBSITE_PICKS_TAG);
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  try {
    const db = createClient(supabaseEnv().url, supabaseEnv().key, { auth: { persistSession: false } });
    const { data: picks } = await db.from("website_picks").select("user_id");
    const ids = (picks ?? []).map((p) => p.user_id as string);
    if (ids.length === 0) return [];
    const { data } = await db
      .from("creator_search_rows")
      .select("user_id, handle, display_name, photo_path, city_slug, niches, skills, max_followers, max_followers_verified")
      .in("user_id", ids)
      .order("max_followers", { ascending: false, nullsFirst: false })
      .limit(limit);
    return (data ?? []) as PickedCreator[];
  } catch (err) {
    console.error("website picks", err);
    return [];
  }
}
