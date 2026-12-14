import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * What happened with the "Let's find your next collaboration!" popup, per member. Saved in email_log
 * (reused as a simple "did this happen, and when first" log, like the collab form-visit tracker), so no new SQL
 * is needed. One row per member per event: the time is the FIRST time it happened. Invisible to members.
 */
export const BASICS_EVENTS = {
  shown: "popup:basics:shown",
  skipped: "popup:basics:skipped",
  submitted: "popup:basics:submitted",
  completed: "popup:basics:all-three",
} as const;
export type BasicsEvent = keyof typeof BASICS_EVENTS;

export async function trackBasics(userId: string, event: BasicsEvent) {
  const db = createAdminClient();
  const { error } = await db
    .from("email_log")
    .upsert({ user_id: userId, topic: BASICS_EVENTS[event] }, { onConflict: "user_id,topic", ignoreDuplicates: true });
  if (error) console.error("basics popup tracking", event, error.code);
}
