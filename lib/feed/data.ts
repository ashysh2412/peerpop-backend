import "server-only";
import { tryActive } from "@/lib/search/active";
import type { createClient } from "@/lib/supabase/server";
import { getSpotlightBlocks, type SpotlightBlock } from "@/lib/spotlight/data";

type Client = Awaited<ReturnType<typeof createClient>>;

export const POST_IMAGE_BUCKET = "post-images";
export const POST_VIDEO_BUCKET = "post-videos";
export const POST_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const FEED_PAGE = 20;

export type FeedPost = {
  id: string;
  author_id: string;
  body: string;
  link_url: string | null;
  image_path: string | null;
  /** Photos after the first, in order. Empty for one-photo and text posts. */
  more_images?: string[];
  /** A video uploaded into the post (Peerpop account only). */
  video_path?: string | null;
  /** A Peerpop Spotlight post: the featured creators shown as cards. */
  spotlight?: SpotlightBlock | null;
  created_at: string;
  author_handle: string;
  author_name: string;
  author_photo: string | null;
  author_city: string | null;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
  is_connection: boolean;
};

export type Comment = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  author: { handle: string; display_name: string; photo_path: string | null } | null;
};

export const POST_MAX_PHOTOS = 10;

/**
 * Adds each post's extra photos and uploaded video. The feed functions return
 * only the first photo, so the rest come from one small extra read. If it
 * fails (for example before a database change is run), posts show as before.
 */
export async function withMoreImages(supabase: Client, posts: FeedPost[]): Promise<FeedPost[]> {
  const ids = posts.map((p) => p.id);
  if (ids.length === 0) return posts;
  type Row = { id: string; more_images: string[] | null; video_path?: string | null; spotlight_event_id?: string | null };
  let res: { data: unknown[] | null; error: unknown } = await supabase.from("posts").select("id, more_images, video_path, spotlight_event_id").in("id", ids);
  if (res.error) res = await supabase.from("posts").select("id, more_images, video_path").in("id", ids);
  if (res.error) res = await supabase.from("posts").select("id, more_images").in("id", ids);
  if (res.error || !res.data) return posts;
  const extra = new Map((res.data as Row[]).map((r) => [r.id, r]));
  const eventIds = [...new Set((res.data as Row[]).map((r) => r.spotlight_event_id).filter((id): id is string => !!id))];
  const spotlights = await getSpotlightBlocks(supabase, eventIds);
  return (
    posts
      // A Spotlight post whose Spotlight was taken down (unpublished) is hidden until it's back.
      .filter((p) => {
        const id = extra.get(p.id)?.spotlight_event_id;
        return !id || spotlights.has(id);
      })
      .map((p) => {
        const e = extra.get(p.id);
        return {
          ...p,
          more_images: e?.more_images ?? [],
          video_path: e?.video_path ?? null,
          spotlight: e?.spotlight_event_id ? (spotlights.get(e.spotlight_event_id) ?? null) : null,
        };
      })
  );
}

export async function getFeed(supabase: Client, before: string | null) {
  const { data } = await supabase.rpc("get_feed", { p_before: before, p_limit: FEED_PAGE });
  const posts = ((data ?? []) as FeedPost[]).map((p) => ({ ...p, like_count: Number(p.like_count), comment_count: Number(p.comment_count) }));
  return withMoreImages(supabase, posts);
}

/** One post in the same shape as the feed, or null if it's gone or hidden. */
export async function getPost(supabase: Client, me: string | null, id: string): Promise<FeedPost | null> {
  const { data: post } = await supabase
    .from("posts")
    .select("id, author_id, body, link_url, image_path, created_at, author:creator_profiles!posts_author_id_fkey(handle, display_name, photo_path, city_slug)")
    .eq("id", id)
    .maybeSingle();
  if (!post) return null;
  const author = post.author as unknown as { handle: string; display_name: string; photo_path: string | null; city_slug: string | null } | null;
  if (!author) return null;
  const [likes, comments, mine] = await Promise.all([
    supabase.from("post_likes").select("post_id", { count: "exact", head: true }).eq("post_id", id),
    supabase.from("post_comments").select("id", { count: "exact", head: true }).eq("post_id", id),
    me ? supabase.from("post_likes").select("post_id", { count: "exact", head: true }).eq("post_id", id).eq("user_id", me) : Promise.resolve({ count: 0 }),
  ]);
  const result: FeedPost = {
    id: post.id,
    author_id: post.author_id,
    body: post.body,
    link_url: post.link_url,
    image_path: post.image_path,
    created_at: post.created_at,
    author_handle: author.handle,
    author_name: author.display_name,
    author_photo: author.photo_path,
    author_city: author.city_slug,
    like_count: likes.count ?? 0,
    comment_count: comments.count ?? 0,
    liked_by_me: (mine.count ?? 0) > 0,
    is_connection: false,
  };
  return (await withMoreImages(supabase, [result]))[0] ?? null;
}

export async function getComments(supabase: Client, postId: string) {
  const { data } = await supabase
    .from("post_comments")
    .select("id, author_id, body, created_at, author:creator_profiles!post_comments_author_id_fkey(handle, display_name, photo_path)")
    .eq("post_id", postId)
    .order("created_at")
    .limit(200);
  return ((data ?? []) as unknown as Comment[]).filter((c) => c.author);
}

export type Suggestion = { user_id: string; handle: string; display_name: string; photo_path: string | null; city_slug: string | null };

/** Listed creators in your city or sharing a niche, that you aren't connected to or waiting on yet. */
export async function getSuggestions(supabase: Client, me: { user_id: string; city_slug: string | null; niches: string[] }, limit = 5) {
  const { data: links } = await supabase
    .from("connections")
    .select("from_user, to_user")
    .or(`from_user.eq.${me.user_id},to_user.eq.${me.user_id}`)
    .in("status", ["pending", "accepted"]);
  const skip = new Set([me.user_id, ...(links ?? []).flatMap((l) => [l.from_user, l.to_user])]);

  const ors = [me.city_slug ? `city_slug.eq.${me.city_slug}` : null, me.niches.length ? `niches.ov.{${me.niches.join(",")}}` : null].filter(Boolean).join(",");
  let query = supabase.from("creator_profiles").select("user_id, handle, display_name, photo_path, city_slug").eq("is_listed", true);
  if (ors) query = query.or(ors);
  const { data } = await query.order("updated_at", { ascending: false }).limit(30);
  return ((data ?? []) as Suggestion[]).filter((s) => !skip.has(s.user_id)).slice(0, limit);
}

/** Follower counts within 3x of each other count as "similar audience". */
const SIMILAR_SIZE = Math.log(3);

export type Match = Suggestion & {
  niches: string[];
  followers: number | null;
  /** Did something on Peerpop this week (SQL 38). */
  active?: boolean;
  /** Why they're suggested: same city, shared niches, and/or a follower count close to yours. */
  why: { city: boolean; niches: string[]; size: boolean };
};

/**
 * "Your collab Jodi" on Home: listed creators who share your city or a niche, so you can
 * collab and swap audiences. Same city and niche first, then niche, then city; within each
 * (and among everyone else), the closest follower count first, then the newest. Works with
 * whatever the profile has: no city or niche still ranks by size, and with nothing at all it
 * shows the newest members, so the row is never empty. Leaves out you, blocked people, and anyone you're connected to or waiting on.
 */
export async function getMatches(
  supabase: Client,
  me: { user_id: string; city_slug: string | null; niches: string[] },
  myFollowers: number | null,
  limit = 10,
): Promise<Match[]> {
  const cols = "user_id, handle, display_name, photo_path, city_slug, niches, max_followers, created_at";
  const [{ data: links }, { data }] = await Promise.all([
    supabase.from("connections").select("from_user, to_user").or(`from_user.eq.${me.user_id},to_user.eq.${me.user_id}`).in("status", ["pending", "accepted"]),
    // Creators active this week are read first, so they're never cut off by the 300 limit.
    tryActive((withActive) => {
      const columns: string = withActive ? `${cols}, active_week` : cols;
      const q = supabase.from("creator_search_rows").select(columns).neq("user_id", me.user_id);
      return (withActive ? q.order("active_week", { ascending: false }) : q).order("created_at", { ascending: false }).limit(300);
    }),
  ]);
  const skip = new Set((links ?? []).flatMap((l) => [l.from_user, l.to_user]));
  type Row = Suggestion & { niches: string[] | null; max_followers: number | null; created_at: string; active_week?: boolean };
  const gap = (n: number | null) => (n && myFollowers ? Math.abs(Math.log(n / myFollowers)) : Infinity);
  return ((data ?? []) as unknown as Row[])
    .filter((r) => !skip.has(r.user_id))
    .map((r, newest) => {
      const city = !!me.city_slug && r.city_slug === me.city_slug;
      const niches = (r.niches ?? []).filter((n) => me.niches.includes(n));
      const tier = (niches.length ? 2 : 0) + (city ? 1 : 0);
      const followers = r.max_followers == null ? null : Number(r.max_followers);
      const active = r.active_week ? 1 : 0;
      return { tier, active, newest, gap: gap(followers), match: { user_id: r.user_id, handle: r.handle, display_name: r.display_name, photo_path: r.photo_path, city_slug: r.city_slug, niches: r.niches ?? [], followers, active: !!r.active_week, why: { city, niches, size: false } } };
    })
    // Anyone sharing your city or a niche first; among them, people active this week (they answer), then the best fit.
    .sort((a, b) => Number(b.tier > 0) - Number(a.tier > 0) || b.active - a.active || b.tier - a.tier || a.gap - b.gap || a.newest - b.newest)
    .slice(0, limit)
    .map((x) => ({ ...x.match, why: { ...x.match.why, size: x.gap <= SIMILAR_SIZE } }));
}

/** The newest listed creators you aren't connected to or waiting on yet. */
export async function getNewCreators(supabase: Client, me: string, limit = 5) {
  const [{ data: links }, { data }] = await Promise.all([
    supabase.from("connections").select("from_user, to_user").or(`from_user.eq.${me},to_user.eq.${me}`).in("status", ["pending", "accepted"]),
    supabase
      .from("creator_profiles")
      .select("user_id, handle, display_name, photo_path, city_slug")
      .eq("is_listed", true)
      .neq("user_id", me)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);
  const skip = new Set((links ?? []).flatMap((l) => [l.from_user, l.to_user]));
  return ((data ?? []) as Suggestion[]).filter((s) => !skip.has(s.user_id)).slice(0, limit);
}

/** Everyone who joined most recently (connections too), newest first, for the circles at the top of Home. */
export async function getRecentJoins(supabase: Client, me: string, limit = 12) {
  const { data } = await supabase
    .from("creator_profiles")
    .select("user_id, handle, display_name, photo_path, city_slug")
    .eq("is_listed", true)
    .neq("user_id", me)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as Suggestion[];
}

export type Photo = { id: string; image_path: string };

/** A creator's latest posts that have a photo, for the grid on their profile. */
export async function getPhotosBy(supabase: Client, authorId: string, limit = 12) {
  const { data } = await supabase
    .from("posts")
    .select("id, image_path")
    .eq("author_id", authorId)
    .is("group_id", null)
    .not("image_path", "is", null)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as Photo[];
}

export type StarterSteps = { photo: boolean; video: boolean; post: boolean; posts: number; connections: number };

/** How far a new creator is with setting up: the "Get started" card on Home. */
export async function getStarterSteps(supabase: Client, me: { user_id: string; photo_path: string | null }): Promise<StarterSteps> {
  const [{ count: videos }, { count: posts }, { count: connections }] = await Promise.all([
    supabase.from("profile_videos").select("id", { count: "exact", head: true }).eq("user_id", me.user_id),
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("author_id", me.user_id),
    supabase
      .from("connections")
      .select("from_user", { count: "exact", head: true })
      .or(`from_user.eq.${me.user_id},to_user.eq.${me.user_id}`)
      .eq("status", "accepted"),
  ]);
  return { photo: !!me.photo_path, video: (videos ?? 0) > 0, post: (posts ?? 0) > 0, posts: posts ?? 0, connections: connections ?? 0 };
}

export type ProfilePost = { id: string; body: string; image_path: string | null; created_at: string; likes: number; comments: number };

/** A creator's latest posts (not in groups), newest first, with like and comment counts, for their profile. */
/**
 * Someone's latest posts in the feed's shape, so a profile can show them exactly as Home does
 * (photos, video, likes, inline comments). Group posts stay in their group.
 */
export async function getFeedPostsBy(
  supabase: Client,
  me: string | null,
  author: { user_id: string; handle: string; display_name: string; photo_path: string | null; city_slug: string | null },
  limit = 5,
): Promise<FeedPost[]> {
  const { data } = await supabase
    .from("posts")
    .select("id, author_id, body, link_url, image_path, created_at, post_likes(count), post_comments(count)")
    .eq("author_id", author.user_id)
    .is("group_id", null)
    .order("created_at", { ascending: false })
    .limit(limit);
  type Row = { id: string; author_id: string; body: string; link_url: string | null; image_path: string | null; created_at: string; post_likes: { count: number }[]; post_comments: { count: number }[] };
  const rows = (data ?? []) as unknown as Row[];
  if (rows.length === 0) return [];
  const { data: mine } = me
    ? await supabase.from("post_likes").select("post_id").eq("user_id", me).in("post_id", rows.map((r) => r.id))
    : { data: [] as { post_id: string }[] };
  const liked = new Set((mine ?? []).map((l) => l.post_id));
  const posts: FeedPost[] = rows.map(({ post_likes, post_comments, ...r }) => ({
    ...r,
    author_handle: author.handle,
    author_name: author.display_name,
    author_photo: author.photo_path,
    author_city: author.city_slug,
    like_count: post_likes[0]?.count ?? 0,
    comment_count: post_comments[0]?.count ?? 0,
    liked_by_me: liked.has(r.id),
    is_connection: false,
  }));
  return withMoreImages(supabase, posts);
}

export async function getPostsBy(supabase: Client, authorId: string, limit = 5) {
  const { data } = await supabase
    .from("posts")
    .select("id, body, image_path, created_at, post_likes(count), post_comments(count)")
    .eq("author_id", authorId)
    .is("group_id", null)
    .order("created_at", { ascending: false })
    .limit(limit);
  type Row = Omit<ProfilePost, "likes" | "comments"> & { post_likes: { count: number }[]; post_comments: { count: number }[] };
  return ((data ?? []) as unknown as Row[]).map(({ post_likes, post_comments, ...p }) => ({
    ...p,
    likes: post_likes[0]?.count ?? 0,
    comments: post_comments[0]?.count ?? 0,
  })) as ProfilePost[];
}
