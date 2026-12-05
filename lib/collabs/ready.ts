import "server-only";
import { getOwnPlatforms } from "@/lib/profile/data";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * What a partner needs to see before saying yes to a collab, in the order we ask for it.
 * "Insta page" = a linked Instagram (or YouTube) account with its follower count, so the
 * followers can be checked on the page itself instead of just typed in.
 */
export const COLLAB_READY_STEPS = ["Photo", "City", "Niche", "Insta page"] as const;
export type CollabReadyStep = (typeof COLLAB_READY_STEPS)[number];

type Account = { platform: string; source?: string | null; self_followers?: number | null; stats?: { followers?: number | null } | null };

/** True when the member linked an Instagram or YouTube page that shows a follower count. */
export function hasProvenPage(accounts: readonly Account[]) {
  return accounts.some(
    (a) => (a.platform === "instagram" || a.platform === "youtube") && ((a.source === "verified" ? a.stats?.followers : a.self_followers) ?? a.stats?.followers ?? 0) > 0,
  );
}

export function collabGaps(p: { photo_path: string | null; city_slug: string | null; niches: string[] | null; page: boolean } | null): CollabReadyStep[] {
  if (!p) return [...COLLAB_READY_STEPS];
  const done: Record<CollabReadyStep, boolean> = {
    Photo: !!p.photo_path,
    City: !!p.city_slug,
    Niche: (p.niches?.length ?? 0) > 0,
    "Insta page": p.page,
  };
  return COLLAB_READY_STEPS.filter((s) => !done[s]);
}

/** What the signed-in member still has to add before they can post a collab (empty = ready). */
export async function getCollabGaps(supabase: Client, userId: string): Promise<CollabReadyStep[]> {
  const [{ data: official }, { data: p }, accounts] = await Promise.all([
    supabase.from("official_accounts").select("user_id").eq("user_id", userId).maybeSingle(),
    supabase.from("creator_profiles").select("photo_path, city_slug, niches").eq("user_id", userId).maybeSingle(),
    getOwnPlatforms(supabase, userId),
  ]);
  // The Peerpop account posts collabs for everyone, so it never has to fill these in.
  if (official) return [];
  if (!p) return [...COLLAB_READY_STEPS];
  return collabGaps({ ...(p as { photo_path: string | null; city_slug: string | null; niches: string[] | null }), page: hasProvenPage(accounts as Account[]) });
}
