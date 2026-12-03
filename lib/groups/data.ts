import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { FEED_PAGE, type FeedPost, withMoreImages } from "@/lib/feed/data";

type Client = Awaited<ReturnType<typeof createClient>>;

export type GroupSummary = {
  id: string;
  slug: string;
  name: string;
  about: string | null;
  join_type: "open" | "approval";
  member_count: number;
  my_status: "member" | "pending" | null;
  my_role: "admin" | "member" | null;
};

export type GroupPerson = {
  user_id: string;
  role: "admin" | "member";
  profile: { handle: string; display_name: string; photo_path: string | null; city_slug: string | null } | null;
};

export async function getGroups(supabase: Client) {
  const { data } = await supabase.rpc("get_groups");
  return (data ?? []) as GroupSummary[];
}

export async function getGroup(supabase: Client, slug: string) {
  const { data } = await supabase.rpc("get_group", { p_slug: slug });
  return ((data ?? []) as GroupSummary[])[0] ?? null;
}

export async function getGroupFeed(supabase: Client, groupId: string, before: string | null) {
  const { data } = await supabase.rpc("get_group_feed", { g: groupId, p_before: before, p_limit: FEED_PAGE });
  const posts = ((data ?? []) as FeedPost[]).map((p) => ({ ...p, like_count: Number(p.like_count), comment_count: Number(p.comment_count) }));
  return withMoreImages(supabase, posts);
}

const PERSON = "user_id, role, profile:creator_profiles!group_members_user_id_fkey(handle, display_name, photo_path, city_slug)";

export async function getMembers(supabase: Client, groupId: string) {
  const { data } = await supabase.from("group_members").select(PERSON).eq("group_id", groupId).eq("status", "member").order("created_at").limit(200);
  return ((data ?? []) as unknown as GroupPerson[]).filter((m) => m.profile);
}

export async function getRequests(supabase: Client, groupId: string) {
  const { data } = await supabase.from("group_members").select(PERSON).eq("group_id", groupId).eq("status", "pending").order("created_at").limit(100);
  return ((data ?? []) as unknown as GroupPerson[]).filter((m) => m.profile);
}

export type GroupPreview = { faces: { name: string; photo_path: string | null }[]; last_post_at: string | null };

/**
 * For the Groups list: a few members' faces and when someone last posted, per group.
 * Row-level security already hides both for private groups you're not in, so those come back empty.
 */
export async function getGroupPreviews(supabase: Client, groupIds: string[]) {
  const previews = new Map<string, GroupPreview>(groupIds.map((id) => [id, { faces: [], last_post_at: null }]));
  if (groupIds.length === 0) return previews;
  const [{ data: members }, { data: posts }] = await Promise.all([
    supabase
      .from("group_members")
      .select("group_id, profile:creator_profiles!group_members_user_id_fkey(display_name, photo_path)")
      .in("group_id", groupIds)
      .eq("status", "member")
      .order("created_at")
      .limit(400),
    supabase.from("posts").select("group_id, created_at").in("group_id", groupIds).order("created_at", { ascending: false }).limit(400),
  ]);
  for (const m of (members ?? []) as unknown as { group_id: string; profile: { display_name: string; photo_path: string | null } | null }[]) {
    const p = previews.get(m.group_id);
    if (p && m.profile && p.faces.length < 4) p.faces.push({ name: m.profile.display_name, photo_path: m.profile.photo_path });
  }
  for (const post of (posts ?? []) as { group_id: string; created_at: string }[]) {
    const p = previews.get(post.group_id);
    if (p && !p.last_post_at) p.last_post_at = post.created_at;
  }
  return previews;
}
