import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { supabaseEnv } from "@/lib/supabase/env";
import type { Niche } from "@/lib/catalog";

/** How many creators the homepage shows (8 on a phone, 12 on a laptop). */
export const TOP_CREATORS_MAX = 12;
/** Fewer than this and the homepage box stays hidden. */
export const TOP_CREATORS_MIN = 4;
/** Only creators with a real audience make the homepage. */
export const TOP_CREATORS_MIN_FOLLOWERS = 1000;

export type TopCreator = {
  user_id: string;
  handle: string;
  display_name: string;
  photo_path: string;
  city_slug: string | null;
  niches: Niche[];
  followers: number;
  /** True for a verified YouTube count ("subs"), false for a self-reported one ("followers"). */
  verified: boolean;
  spotlight: boolean;
};

type Row = Omit<TopCreator, "followers" | "verified" | "spotlight" | "photo_path"> & {
  photo_path: string | null;
  max_followers: number | null;
  max_followers_verified: boolean;
};

/**
 * The biggest real creators on Peerpop for the signed-out homepage: listed, public members with
 * a profile photo and at least 1K followers, biggest audience first. Never the Peerpop account,
 * never a private profile, and never a count of how many members there are.
 */
export async function getTopCreators(): Promise<TopCreator[]> {
  try {
    // Without the secret key (e.g. a preview build), read as a signed-out visitor instead.
    const db = process.env.SUPABASE_SECRET_KEY
      ? createAdminClient()
      : createClient(supabaseEnv().url, supabaseEnv().key, { auth: { persistSession: false } });
    const [{ data }, { data: official }] = await Promise.all([
      db
        .from("creator_search_rows")
        .select("user_id, handle, display_name, photo_path, city_slug, niches, max_followers, max_followers_verified")
        .not("photo_path", "is", null)
        .gte("max_followers", TOP_CREATORS_MIN_FOLLOWERS)
        .order("max_followers", { ascending: false })
        .limit(40),
      db.from("official_accounts").select("user_id"),
    ]);
    const skip = new Set((official ?? []).map((o) => o.user_id as string));
    const rows = ((data ?? []) as Row[]).filter((r) => !skip.has(r.user_id) && r.photo_path);
    const ids = rows.map((r) => r.user_id);
    if (ids.length === 0) return [];
    const [{ data: hidden }, { data: awards }] = await Promise.all([
      db.from("creator_profiles").select("user_id").in("user_id", ids).eq("is_private", true),
      db.from("spotlight_awards").select("user_id").in("user_id", ids).eq("status", "active").not("awarded_at", "is", null),
    ]);
    const privateIds = new Set((hidden ?? []).map((p) => p.user_id as string));
    const starred = new Set((awards ?? []).map((a) => a.user_id as string));
    return rows
      .filter((r) => !privateIds.has(r.user_id))
      .slice(0, TOP_CREATORS_MAX)
      .map((r) => ({
        user_id: r.user_id,
        handle: r.handle,
        display_name: r.display_name.trim(),
        photo_path: r.photo_path!,
        city_slug: r.city_slug,
        niches: r.niches ?? [],
        followers: r.max_followers!,
        verified: r.max_followers_verified,
        spotlight: starred.has(r.user_id),
      }));
  } catch {
    // The homepage must never break because of this box.
    return [];
  }
}
