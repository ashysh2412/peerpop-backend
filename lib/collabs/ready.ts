import "server-only";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

/** What a partner needs to see before saying yes to a collab, in the order we ask for it. */
export const COLLAB_READY_STEPS = ["Photo", "City", "Niche", "Followers"] as const;
export type CollabReadyStep = (typeof COLLAB_READY_STEPS)[number];

export function collabGaps(p: { photo_path: string | null; city_slug: string | null; niches: string[] | null; followers: number | null } | null): CollabReadyStep[] {
  if (!p) return [...COLLAB_READY_STEPS];
  const done: Record<CollabReadyStep, boolean> = {
    Photo: !!p.photo_path,
    City: !!p.city_slug,
    Niche: (p.niches?.length ?? 0) > 0,
    Followers: (p.followers ?? 0) > 0,
  };
  return COLLAB_READY_STEPS.filter((s) => !done[s]);
}

/** What the signed-in member still has to add before they can post a collab (empty = ready). */
export async function getCollabGaps(supabase: Client, userId: string): Promise<CollabReadyStep[]> {
  const [{ data: official }, { data: p }, { data: row }] = await Promise.all([
    supabase.from("official_accounts").select("user_id").eq("user_id", userId).maybeSingle(),
    supabase.from("creator_profiles").select("photo_path, city_slug, niches").eq("user_id", userId).maybeSingle(),
    supabase.from("creator_search_rows").select("max_followers").eq("user_id", userId).maybeSingle(),
  ]);
  // The Peerpop account posts collabs for everyone, so it never has to fill these in.
  if (official) return [];
  if (!p) return [...COLLAB_READY_STEPS];
  return collabGaps({ ...(p as { photo_path: string | null; city_slug: string | null; niches: string[] | null }), followers: row ? Number(row.max_followers ?? 0) : null });
}
