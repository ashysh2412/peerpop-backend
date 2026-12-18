import type { SupabaseClient } from "@supabase/supabase-js";
import type { CreatorRow } from "@/components/creator-card";
import { tryActive } from "./active";
import { FOLLOWER_BUCKETS, PAGE_SIZE, type SearchFilters } from "./params";

const COLUMNS =
  "user_id, handle, display_name, photo_path, city_slug, niches, open_to_collab, max_followers, max_followers_verified, has_verified, avg_views, avg_views_verified";

/**
 * The Creators page for signed-in members (with or without a name typed). It reads the same creator_search_rows view as the
 * search_creators function, so hidden profiles ("Show my profile in search" off) and
 * blocked people stay out, and it applies the same filters. No database change needed.
 */
export async function searchByName(supabase: SupabaseClient, f: SearchFilters, opts: { activeFirst?: boolean } = {}) {
  const { data, count, error } = await tryActive((withActive) => {
    const { query, from } = filtered(supabase, f, withActive);
    // Creators who did something this week first, so asks go to people who answer (owner, 18 Dec).
    // Creators only: brands keep the plain "Biggest audience" order.
    const q = opts.activeFirst && withActive && f.sort === "audience" ? query.order("active_week", { ascending: false }) : query;
    // Highest followers first: the bigger of each creator's Instagram and YouTube counts (owner, 10 Dec).
    // Then, among people with no follower count, those with a photo before blank letter-only profiles (owner, 18 Dec).
    return q
      .order("max_followers", { ascending: false, nullsFirst: false })
      .order("photo_path", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false })
      .range(from, from + PAGE_SIZE - 1);
  });
  const total = count ?? 0;
  const rows = ((data ?? []) as unknown as Omit<CreatorRow, "total_count">[]).map((r) => ({ ...r, total_count: total }));
  return { data: rows, error };
}

/**
 * What signed-out visitors see: creators with a profile photo, highest followers first (the
 * bigger of their Instagram and YouTube counts, verified or not), with the same filters.
 */
export async function searchForGuests(supabase: SupabaseClient, f: SearchFilters, limit: number) {
  const { query } = filtered(supabase, f);
  const { data, count, error } = await query
    .not("photo_path", "is", null)
    .order("max_followers", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range(0, limit - 1);
  const total = count ?? 0;
  const rows = ((data ?? []) as unknown as Omit<CreatorRow, "total_count">[]).map((r) => ({ ...r, total_count: total }));
  return { data: rows, error };
}

function filtered(supabase: SupabaseClient, f: SearchFilters, withActive = false) {
  const bucket = FOLLOWER_BUCKETS.find(([b]) => b === f.followers);
  const columns: string = withActive ? `${COLUMNS}, active_week` : COLUMNS;
  let query = supabase.from("creator_search_rows").select(columns, { count: "exact" });
  if (f.q) query = query.ilike("display_name", `%${f.q}%`);
  if (f.city) query = query.eq("city_slug", f.city);
  if (f.niches.length) query = query.overlaps("niches", f.niches);
  if (f.skills.length) query = query.overlaps("skills", f.skills);
  if (f.langs.length) query = query.overlaps("languages", f.langs);
  if (bucket?.[2] != null) query = query.gte("max_followers", bucket[2]);
  if (bucket?.[3] != null) query = query.lt("max_followers", bucket[3]);
  if (f.collab) query = query.eq("open_to_collab", true);
  if (f.verified) query = query.eq("has_verified", true);
  if (f.sort === "views") query = query.order("avg_views", { ascending: false, nullsFirst: false });
  // Newest first: who just joined (brands and agencies like to see new creators).
  if (f.sort === "newest") query = query.order("created_at", { ascending: false });
  return { query, from: (f.page - 1) * PAGE_SIZE };
}

/** The creators the admin picked for the website (Admin → Website creators), highest followers first. */
export async function websitePicks(supabase: SupabaseClient) {
  const { data: picks } = await supabase.from("website_picks").select("user_id");
  const ids = (picks ?? []).map((p) => p.user_id as string);
  if (ids.length === 0) return [];
  const { data } = await supabase
    .from("creator_search_rows")
    .select(COLUMNS)
    .in("user_id", ids)
    .order("max_followers", { ascending: false, nullsFirst: false });
  return ((data ?? []) as Omit<CreatorRow, "total_count">[]).map((r) => ({ ...r, total_count: 0 }));
}
