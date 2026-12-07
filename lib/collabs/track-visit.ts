import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Topic stored in email_log (reused as a simple "did this happen" log, so no new SQL is needed). */
export const FORM_VISIT_TOPIC = "visit:collabs-new";

/** Records the FIRST time a member opens the "Post a collab" page (e.g. from the Peerpop chat link). Invisible to members. */
export async function recordFormVisit(userId: string) {
  const db = createAdminClient();
  const { error } = await db.from("email_log").upsert({ user_id: userId, topic: FORM_VISIT_TOPIC }, { onConflict: "user_id,topic", ignoreDuplicates: true });
  if (error) console.error("form visit", error.code);
}
