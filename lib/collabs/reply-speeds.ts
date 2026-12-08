import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { type InterestTimes, type ReplySpeed, replySpeed } from "./reply-speed";

/**
 * Reply speed of each collab. Only the poster can read their "I'm in" requests, so this reads them
 * with the server key and hands back just the label. Without the key (a preview build) every
 * collab gets no label, and nothing is hidden.
 */
export async function getReplySpeeds(postIds: string[], now: number): Promise<Map<string, ReplySpeed>> {
  const speeds = new Map<string, ReplySpeed>();
  if (!postIds.length || !process.env.SUPABASE_SECRET_KEY) return speeds;
  try {
    const { data } = await createAdminClient()
      .from("collab_interests")
      .select("post_id, status, created_at, responded_at")
      .in("post_id", postIds)
      .limit(5000);
    const byPost = new Map<string, InterestTimes[]>();
    for (const r of (data ?? []) as (InterestTimes & { post_id: string })[]) {
      byPost.set(r.post_id, [...(byPost.get(r.post_id) ?? []), r]);
    }
    for (const id of postIds) speeds.set(id, replySpeed(byPost.get(id) ?? [], now));
  } catch {
    // A label must never break a page.
  }
  return speeds;
}
