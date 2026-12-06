import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { collabAskText } from "./ask-text";

type Admin = ReturnType<typeof createAdminClient>;

/**
 * New members get "what kind of collab partner do you need?" right after the welcome, instead of
 * their first Jodis. OFF until the user approves the wording; while off, Jodis go out as before.
 */
export const COLLAB_ASK_ON = true;
/** Send the welcome and the collab ask as ONE chat (WELCOME_COLLAB_TEXT). Off until the user OKs the draft. */
export const MERGED_WELCOME_ON = false;

/** Sends "what kind of collab partner are you looking for?" to each person (the form asks for missing profile details). */
export async function sendCollabAsks(db: Admin, officialId: string, people: { id: string; name: string | null }[]) {
  if (!people.length) return 0;
  const messages = people.map((p) => ({ sender_id: officialId, recipient_id: p.id, body: collabAskText(p.name) }));
  const { error } = await db.from("messages").insert(messages);
  if (error) console.error("collab ask", error);
  return error ? 0 : messages.length;
}
