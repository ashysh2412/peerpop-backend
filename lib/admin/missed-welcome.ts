import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AdminUser } from "./data";

/** How far back the Admin check looks. */
const LOOK_BACK = 7 * 24 * 60 * 60 * 1000;
/** A brand-new sign-up gets a few minutes before counting as "missed". */
const GRACE = 10 * 60 * 1000;

/** Recent members (last 7 days, joined over 10 minutes ago) who have a profile but never got a chat from the Peerpop account. */
export async function missedWelcomes(users: AdminUser[], now: number): Promise<AdminUser[]> {
  const db = createAdminClient();
  const { data: official } = await db.from("official_accounts").select("user_id").order("created_at").limit(1).maybeSingle();
  const officialId = (official?.user_id as string | undefined) ?? null;
  if (!officialId) return [];
  const recent = users.filter((u) => {
    const age = now - Date.parse(u.joined);
    return u.id !== officialId && !!u.handle && age > GRACE && age < LOOK_BACK;
  });
  const got = new Set<string>();
  for (let i = 0; i < recent.length; i += 150) {
    const ids = recent.slice(i, i + 150).map((u) => u.id);
    const { data, error } = await db.from("messages").select("recipient_id").eq("sender_id", officialId).in("recipient_id", ids).limit(1000);
    if (error) throw error;
    for (const m of data ?? []) got.add(m.recipient_id as string);
  }
  const { data: blocks } = await db.from("blocks").select("blocker_id, blocked_id").or(`blocker_id.eq.${officialId},blocked_id.eq.${officialId}`);
  const blocked = new Set((blocks ?? []).map((b) => (b.blocker_id === officialId ? b.blocked_id : b.blocker_id) as string));
  return recent.filter((u) => !got.has(u.id) && !blocked.has(u.id));
}
