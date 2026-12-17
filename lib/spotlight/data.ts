import "server-only";
import type { createClient } from "@/lib/supabase/server";
import type { SpotlightPlatform } from "./rules";

type Client = Awaited<ReturnType<typeof createClient>>;

export type SpotlightCreator = {
  award_id: string;
  /** Each creator's own platform, so one Spotlight can mix Instagram and YouTube. */
  platform: SpotlightPlatform | null;
  user_id: string;
  handle: string;
  display_name: string;
  photo_path: string | null;
  niches: string[];
  follower_count: number | null;
  count_source: "verified" | "admin_checked";
  /** Weekly editions: the craft line, the intro and the featured video. */
  specialisation: string | null;
  intro: string | null;
  video_id: string | null;
};

export type SpotlightKind = "audience" | "edition";

export type SpotlightBlock = {
  id: string;
  title: string;
  category: string;
  description: string;
  platform: SpotlightPlatform | null;
  published_at: string | null;
  post_id: string | null;
  /** "edition" = a weekly editorial edition (no counts); "audience" = the 10 Dec style. */
  kind: SpotlightKind;
  edition: number | null;
  tagline: string;
  creators: SpotlightCreator[];
};

export type Achievement = {
  award_id: string;
  event_id: string;
  title: string;
  category: string;
  description: string;
  platform: SpotlightPlatform | null;
  follower_count: number | null;
  count_source: "verified" | "admin_checked";
  awarded_at: string | null;
  post_id: string | null;
  kind: SpotlightKind;
  edition: number | null;
};

type AwardRow = {
  id: string;
  event_id: string;
  user_id: string;
  platform: SpotlightPlatform | null;
  follower_count: number | null;
  count_source: "verified" | "admin_checked";
  created_at: string;
  specialisation?: string | null;
  intro?: string | null;
  video_id?: string | null;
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
  const EVENT = "id, title, category, description, platform, published_at, post_id";
  const AWARD = "id, event_id, user_id, platform, follower_count, count_source, created_at, profile:creator_profiles(handle, display_name, photo_path, niches)";
  const read = (editions: boolean) =>
    Promise.all([
      supabase.from("spotlight_events").select(editions ? `${EVENT}, kind, edition, tagline` : EVENT).in("id", eventIds),
      supabase
        .from("spotlight_awards")
        .select(editions ? `${AWARD}, specialisation, intro, video_id` : AWARD)
        .in("event_id", eventIds)
        .eq("status", "active")
        .order("created_at"),
    ]);
  // Before SQL 34 is run, the edition columns don't exist yet: read the old ones.
  let [{ data: events, error }, { data: awards }] = await read(true);
  if (error) [{ data: events, error }, { data: awards }] = await read(false);
  if (error || !events) return blocks;
  for (const raw of events as unknown as Partial<SpotlightBlock>[]) {
    const e = raw as SpotlightBlock;
    blocks.set(e.id, { ...e, kind: e.kind ?? "audience", edition: e.edition ?? null, tagline: e.tagline ?? "", creators: [] });
  }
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
      specialisation: a.specialisation ?? null,
      intro: a.intro ?? null,
      video_id: a.video_id ?? null,
    });
  }
  return blocks;
}

/** Every active Spotlight a creator received, newest first. Empty when none, or before SQL 27 is run. */
export async function getAchievements(supabase: Client, userId: string): Promise<Achievement[]> {
  const COLS = "id, event_id, platform, follower_count, count_source, awarded_at, event:spotlight_events(title, category, description, platform, post_id, status";
  const read = (editions: boolean) =>
    supabase
      .from("spotlight_awards")
      .select(editions ? `${COLS}, kind, edition)` : `${COLS})`)
      .eq("user_id", userId)
      .eq("status", "active")
      .order("awarded_at", { ascending: false });
  let { data, error } = await read(true);
  if (error) ({ data, error } = await read(false));
  if (error || !data) return [];
  type Row = {
    id: string;
    event_id: string;
    platform: SpotlightPlatform | null;
    follower_count: number | null;
    count_source: "verified" | "admin_checked";
    awarded_at: string | null;
    event: { title: string; category: string; description: string; platform: SpotlightPlatform; post_id: string | null; status: string; kind?: SpotlightKind; edition?: number | null } | null;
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
      kind: r.event!.kind ?? "audience",
      edition: r.event!.edition ?? null,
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
