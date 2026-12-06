import "server-only";
import { officialSender } from "@/lib/admin/official";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendCollabAsks } from "./ask";

/**
 * One-time chat to every member, the night the tick-box collab form went live:
 * "what kind of collab partner are you looking for?" Chat only (no email). Runs from the collab-ask cron,
 * only inside the window below, and skips anyone who already got it, so it can never repeat.
 */
export const ASK_ALL_ON = false; // one-time send on 5 Dec is done
export const ASK_ALL_FROM = Date.parse("2026-12-05T16:55:00Z"); // Sat 5 Dec, 10:25 PM IST
export const ASK_ALL_UNTIL = Date.parse("2026-12-05T19:00:00Z"); // 12:30 AM IST
/** Every version of the ask starts with this, so "already asked" can be read from the chats themselves. */
export const ASK_MARKER = "what kind of collab partner are you looking for?";

export async function sendCollabAskToAll(now: number): Promise<{ sent: number; skipped: string | null }> {
  if (!ASK_ALL_ON) return { sent: 0, skipped: "off" };
  if (now < ASK_ALL_FROM || now > ASK_ALL_UNTIL) return { sent: 0, skipped: "outside window" };
  const db = createAdminClient();
  const official = await officialSender(db);
  if (!official.id) return { sent: 0, skipped: "no official account" };
  const [{ data: profiles, error }, { data: asked }] = await Promise.all([
    db.from("creator_profiles").select("user_id, display_name, handle").not("handle", "is", null).limit(20000),
    db.from("messages").select("recipient_id").eq("sender_id", official.id).ilike("body", `%${ASK_MARKER}%`).limit(20000),
  ]);
  if (error) throw error;
  const done = new Set((asked ?? []).map((m) => m.recipient_id as string));
  const people = (profiles ?? [])
    .filter((p) => p.user_id !== official.id && !official.blocked.has(p.user_id as string) && !done.has(p.user_id as string))
    .map((p) => ({ id: p.user_id as string, name: (p.display_name as string | null) ?? null }));
  let sent = 0;
  for (let i = 0; i < people.length; i += 100) sent += await sendCollabAsks(db, official.id, people.slice(i, i + 100));
  return { sent, skipped: null };
}
