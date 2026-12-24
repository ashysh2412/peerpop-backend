import type { SupabaseClient } from "@supabase/supabase-js";
import type { CreatorRow } from "@/components/creator-card";
import { tryActive } from "./active";
import type { Me } from "@/lib/people/reasons";
import { type Rankable, rankByRelevance } from "./relevance";
import { FOLLOWER_BUCKETS, PAGE_SIZE, type SearchFilters } from "./params";

const COLUMNS =
  "user_id, handle, display_name, photo_path, city_slug, niches, open_to_collab, max_followers, max_followers_verified, has_verified, avg_views, avg_views_verified, followers_checked";

/**
 * The Creators page for signed-in members (with or without a name typed). It reads the same creator_search_rows view as the
 * search_creators function, so hidden profiles ("Show my profile in search" off) and
 * blocked people stay out, and it applies the same filters. No database change needed.
 */
export async function searchByName(supabase: SupabaseClient, f: SearchFilters, opts: { activeFirst?: boolean; relevantFor?: Me } = {}) {
  if (opts.relevantFor && f.sort === "relevant") return searchRelevant(supabase, f, opts.relevantFor);
  const { data, count, error } = await tryActive((withActive) => {
    const { query, from } = filtered(supabase, f, withActive);
    // Off on Find creators: the owner wants the biggest creators on top for everyone (18 Dec).
    // Cards still show the "Active this week" tag.
    const q = opts.activeFirst && withActive && f.sort === "audience" ? query.order("active_week", { ascending: false }) : query;
    // Highest followers first: the bigger of each creator's Instagram and YouTube counts (owner, 10 Dec).
    // Then, among people with no follower count, those with a photo before blank letter-only profiles (owner, 18 Dec).
    return q
      .order("max_followers", { ascending: false, nullsFirst: false })
      .order("photo_path", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false })
      // A last tie-break so the order never shifts between pages.
      .order("user_id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
  });
  const total = count ?? 0;
  const rows = ((data ?? []) as unknown as Omit<CreatorRow, "total_count">[]).map((r) => ({ ...r, total_count: total }));
  return { data: rows, error };
}

/** How many matching creators we rank in memory; Peerpop is well under this today. */
const RELEVANT_POOL = 1000;

/**
 * Discover for signed-in creators (23 Dec brief): skills, city, category, language and recent activity
 * first, followers only as a tie-break. Ranks every match, then cuts the page.
 */
async function searchRelevant(supabase: SupabaseClient, f: SearchFilters, me: Me) {
  const { data, count, error } = await tryActive((withActive) => {
    const { query } = filtered(supabase, f, withActive, ", skills, languages, created_at");
    return query.order("max_followers", { ascending: false, nullsFirst: false }).range(0, RELEVANT_POOL - 1);
  });
  const all = (data ?? []) as unknown as (Omit<CreatorRow, "total_count"> & Rankable)[];
  const from = (f.page - 1) * PAGE_SIZE;
  const rows = rankByRelevance(all, me, Date.now())
    .slice(from, from + PAGE_SIZE)
    .map((r) => ({ ...r, total_count: count ?? all.length }));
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

function filtered(supabase: SupabaseClient, f: SearchFilters, withActive = false, extra = "") {
  const bucket = FOLLOWER_BUCKETS.find(([b]) => b === f.followers);
  // The newer columns (active_week, SQL 38; availability, SQL 41) are only asked for on the first try,
  // so the page still works (without those tags) if a SQL hasn't been run yet.
  const columns: string = (withActive ? `${COLUMNS}, active_week, availability` : COLUMNS) + extra;
  let query = supabase.from("creator_search_rows").select(columns, { count: "exact" });
  if (f.q) query = query.ilike("display_name", `%${f.q}%`);
  if (f.city) query = query.eq("city_slug", f.city);
  if (f.niches.length) query = query.overlaps("niches", f.niches);
  if (f.skills.length) query = query.overlaps("skills", f.skills);
  if (f.langs.length) query = query.overlaps("languages", f.langs);
  if (bucket?.[2] != null) query = query.gte("max_followers", bucket[2]);
  if (bucket?.[3] != null) query = query.lt("max_followers", bucket[3]);
  // Only creators who ticked it themselves (SQL 41), never the old default-on flag.
  if (f.collab && withActive) query = query.contains("availability", ["collaborations"]);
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
