import "server-only";
import { getOwnPlatforms } from "@/lib/profile/data";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

import { COLLAB_READY_STEPS, type CollabReadyStep } from "./ready-steps";

export { COLLAB_READY_STEPS, type CollabReadyStep };

type Account = { platform: string; source?: string | null; self_followers?: number | null; stats?: { followers?: number | null } | null };

/** True when the member linked an Instagram or YouTube page that shows a follower count. */
export function hasProvenPage(accounts: readonly Account[]) {
  return accounts.some(
    (a) => (a.platform === "instagram" || a.platform === "youtube") && ((a.source === "verified" ? a.stats?.followers : a.self_followers) ?? a.stats?.followers ?? 0) > 0,
  );
}

export function collabGaps(p: { city_slug: string | null; niches: string[] | null; page: boolean } | null): CollabReadyStep[] {
  if (!p) return [...COLLAB_READY_STEPS];
  const done: Record<CollabReadyStep, boolean> = {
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
    supabase.from("creator_profiles").select("city_slug, niches").eq("user_id", userId).maybeSingle(),
    getOwnPlatforms(supabase, userId),
  ]);
  // The Peerpop account posts collabs for everyone, so it never has to fill these in.
  if (official) return [];
  if (!p) return [...COLLAB_READY_STEPS];
  return collabGaps({ ...(p as { city_slug: string | null; niches: string[] | null }), page: hasProvenPage(accounts as Account[]) });
}
