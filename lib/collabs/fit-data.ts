import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { fitsCollab, type FitMember, type FitPost } from "./fit";

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * Which of these collabs fit the signed-in member: their city, niches, skills and followers
 * against what each poster asked for. Empty when signed out or the profile has nothing to match on.
 */
export async function getFits(supabase: Client, userId: string | null | undefined, posts: (FitPost & { id: string })[]) {
  const fits = new Set<string>();
  if (!userId || posts.length === 0) return fits;
  const authors = [...new Set(posts.map((p) => p.author_id))];
  const { data } = await supabase
    .from("creator_search_rows")
    .select("user_id, city_slug, niches, skills, max_followers")
    .in("user_id", [userId, ...authors]);
  const rows = (data ?? []) as { user_id: string; city_slug: string | null; niches: string[]; skills: string[]; max_followers: number | null }[];
  const row = rows.find((r) => r.user_id === userId);
  if (!row) return fits;
  const me: FitMember = { user_id: userId, city_slug: row.city_slug, niches: row.niches ?? [], skills: row.skills ?? [], followers: row.max_followers };
  const followers = new Map(rows.map((r) => [r.user_id, r.max_followers]));
  for (const p of posts) if (fitsCollab(p, me, followers.get(p.author_id) ?? null)) fits.add(p.id);
  return fits;
}
