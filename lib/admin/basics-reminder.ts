import "server-only";
import { officialSender } from "@/lib/admin/official";
import { createAdminClient } from "@/lib/supabase/admin";
import { BASICS_TEXT, personalise } from "./broadcast";
import { BASICS_MARKER, basicsReminderRecipients } from "./basics-reminder-plan";
import { getAdminOverview } from "./data";

/** Kill switch: nothing is sent while this is false. */
/** OFF since 6 Dec 2026: members get only the welcome + the collab-partner chat. */
export const BASICS_REMINDER_ON = false;

/** Tonight's list: members missing their city or niche who are due a reminder. */
export async function planBasicsReminders(now: number) {
  const db = createAdminClient();
  const official = await officialSender(db);
  if (!official.id) return { official, people: [] };
  const [{ users }, { data: sent }] = await Promise.all([
    getAdminOverview(now),
    db.from("messages").select("recipient_id, created_at").eq("sender_id", official.id).like("body", `%${BASICS_MARKER}%`).limit(20000),
  ]);
  const people = basicsReminderRecipients(
    users,
    official.id,
    official.blocked,
    (sent ?? []).map((m) => ({ to: m.recipient_id as string, at: m.created_at as string })),
    now,
  );
  return { official, people };
}

/** Evening run: one chat from the Peerpop account. No email. */
export async function sendBasicsReminders(now: number): Promise<number> {
  if (!BASICS_REMINDER_ON) return 0;
  const { official, people } = await planBasicsReminders(now);
  if (!official.id || people.length === 0) return 0;
  const { error } = await createAdminClient()
    .from("messages")
    .insert(people.map((p) => ({ sender_id: official.id, recipient_id: p.id, body: personalise(BASICS_TEXT, p.name) })));
  if (error) throw error;
  return people.length;
}
