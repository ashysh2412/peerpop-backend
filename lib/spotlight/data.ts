import "server-only";
import type { createClient } from "@/lib/supabase/server";
import type { SpotlightPlatform } from "./rules";

type Client = Awaited<ReturnType<typeof createClient>>;

export type SpotlightCreator = {
  award_id: string;
  /** Each creator's own platform, so one Spotlight can mix Instagram and YouTube. */
  platform: SpotlightPlatform;
  user_id: string;
  handle: string;
  display_name: string;
  photo_path: string | null;
  niches: string[];
  follower_count: number | null;
  count_source: "verified" | "admin_checked";
};

export type SpotlightBlock = {
  id: string;
  title: string;
  category: string;
  description: string;
  platform: SpotlightPlatform;
  published_at: string | null;
  post_id: string | null;
  creators: SpotlightCreator[];
};

export type Achievement = {
  award_id: string;
  event_id: string;
  title: string;
  category: string;
  description: string;
  platform: SpotlightPlatform;
  follower_count: number | null;
  count_source: "verified" | "admin_checked";
  awarded_at: string | null;
  post_id: string | null;
};

type AwardRow = {
  id: string;
  event_id: string;
  user_id: string;
  platform: SpotlightPlatform;
  follower_count: number | null;
  count_source: "verified" | "admin_checked";
  created_at: string;
  profile: { handle: string; display_name: string; photo_path: string | null; niches: string[] | null } | null;
};

/**
 * The Spotlight shown inside each feed post, by event. Members only see published events and
 * active badges (the database decides), so a revoked creator drops out of the post too.
 * With the admin client it also reads drafts, for the admin preview.
 */
export async function getSpotlightBlocks(supabase: Client, eventIds: string[]): Promise<Map<string, SpotlightBlock>> {
  const blocks = new Map<string, SpotlightBlock>();
  if (eventIds.length === 0) return blocks;
  const [{ data: events, error }, { data: awards }] = await Promise.all([
    supabase.from("spotlight_events").select("id, title, category, description, platform, published_at, post_id").in("id", eventIds),
    supabase
      .from("spotlight_awards")
      .select("id, event_id, user_id, platform, follower_count, count_source, created_at, profile:creator_profiles(handle, display_name, photo_path, niches)")
      .in("event_id", eventIds)
      .eq("status", "active")
      .order("created_at"),
  ]);
  if (error || !events) return blocks;
  for (const e of events) blocks.set(e.id as string, { ...(e as Omit<SpotlightBlock, "creators">), creators: [] });
  for (const a of (awards ?? []) as unknown as AwardRow[]) {
    if (!a.profile) continue;
    blocks.get(a.event_id)?.creators.push({
      award_id: a.id,
      platform: a.platform,
      user_id: a.user_id,
      handle: a.profile.handle,
      display_name: a.profile.display_name,
      photo_path: a.profile.photo_path,
      niches: a.profile.niches ?? [],
      follower_count: a.follower_count === null ? null : Number(a.follower_count),
      count_source: a.count_source,
    });
  }
  return blocks;
}

/** Every active Spotlight a creator received, newest first. Empty when none, or before SQL 27 is run. */
export async function getAchievements(supabase: Client, userId: string): Promise<Achievement[]> {
  const { data, error } = await supabase
    .from("spotlight_awards")
    .select("id, event_id, platform, follower_count, count_source, awarded_at, event:spotlight_events(title, category, description, platform, post_id, status)")
    .eq("user_id", userId)
    .eq("status", "active")
    .order("awarded_at", { ascending: false });
  if (error || !data) return [];
  type Row = {
    id: string;
    event_id: string;
    platform: SpotlightPlatform;
    follower_count: number | null;
    count_source: "verified" | "admin_checked";
    awarded_at: string | null;
    event: { title: string; category: string; description: string; platform: SpotlightPlatform; post_id: string | null; status: string } | null;
  };
  return ((data ?? []) as unknown as Row[])
    .filter((r) => r.event && r.event.status === "published")
    .map((r) => ({
      award_id: r.id,
      event_id: r.event_id,
      title: r.event!.title,
      category: r.event!.category,
      description: r.event!.description,
      platform: r.platform,
      follower_count: r.follower_count === null ? null : Number(r.follower_count),
      count_source: r.count_source,
      awarded_at: r.awarded_at,
      post_id: r.event!.post_id,
    }));
}

/** Spotlight posts still pinned to the top of the feed (newest first). Empty before SQL 27 is run. */
export async function getPinnedPostIds(supabase: Client, nowIso: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("posts")
    .select("id")
    .not("spotlight_event_id", "is", null)
    .gt("pinned_until", nowIso)
    .is("group_id", null)
    .order("created_at", { ascending: false })
    .limit(3);
  if (error || !data) return [];
  return data.map((r) => r.id as string);
}
