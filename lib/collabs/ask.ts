import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { collabAskText } from "./ask-text";
import { collabGaps } from "./ready";

type Admin = ReturnType<typeof createAdminClient>;

/**
 * New members get "what kind of collab partner do you need?" right after the welcome, instead of
 * their first Jodis. OFF until the user approves the wording; while off, Jodis go out as before.
 */
export const COLLAB_ASK_ON = false;

/** Sends the second chat (collab ask) to each new member, asking incomplete ones to finish their profile first. */
export async function sendCollabAsks(db: Admin, officialId: string, people: { id: string; name: string | null }[]) {
  if (!people.length) return 0;
  const ids = people.map((p) => p.id);
  const [{ data: profiles }, { data: rows }] = await Promise.all([
    db.from("creator_profiles").select("user_id, photo_path, city_slug, niches").in("user_id", ids),
    db.from("creator_search_rows").select("user_id, max_followers").in("user_id", ids),
  ]);
  const byId = new Map((profiles ?? []).map((p) => [p.user_id as string, p]));
  const followers = new Map((rows ?? []).map((r) => [r.user_id as string, Number(r.max_followers ?? 0)]));
  const messages = people.map((p) => {
    const prof = byId.get(p.id) as { photo_path: string | null; city_slug: string | null; niches: string[] | null } | undefined;
    const gaps = collabGaps(prof ? { ...prof, followers: followers.get(p.id) ?? null } : null);
    return { sender_id: officialId, recipient_id: p.id, body: collabAskText(p.name, gaps) };
  });
  const { error } = await db.from("messages").insert(messages);
  if (error) console.error("collab ask", error);
  return error ? 0 : messages.length;
}
