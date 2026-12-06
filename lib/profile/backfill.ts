import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { startingName } from "./ensure";
import { handleFromName, withSuffix } from "./handle";

/** Give people an hour to land on the app themselves (that makes their profile and sends the welcome instantly). */
const SETTLE = 60 * 60 * 1000;

/**
 * Makes a profile for everyone who signed up but never got one (they left before the first page
 * loaded), so the welcome chat can reach them too. Run just before the auto-welcome.
 */
export async function createMissingProfiles(now: number): Promise<number> {
  const db = createAdminClient();
  const users: { id: string; email?: string; created_at: string; user_metadata?: Record<string, unknown> }[] = [];
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 1000) break;
  }
  const { data: profiles, error } = await db.from("creator_profiles").select("user_id").limit(50000);
  if (error) throw error;
  const have = new Set((profiles ?? []).map((p) => p.user_id as string));
  const missing = users.filter((u) => !have.has(u.id) && now - Date.parse(u.created_at) > SETTLE);
  let made = 0;
  for (const u of missing) {
    const display_name = startingName({ email: u.email, user_metadata: u.user_metadata } as Parameters<typeof startingName>[0]);
    const base = handleFromName(display_name);
    for (let attempt = 0; attempt < 6; attempt++) {
      const handle = attempt === 0 ? base : withSuffix(base);
      const { error: insertError } = await db.from("creator_profiles").insert({ user_id: u.id, handle, display_name, open_to_collab: true });
      if (!insertError) {
        made++;
        break;
      }
      if (insertError.code !== "23505") {
        console.error("backfill profile", insertError);
        break;
      }
    }
  }
  return made;
}
