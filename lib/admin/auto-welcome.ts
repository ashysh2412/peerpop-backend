import "server-only";
import { officialSender } from "@/lib/admin/official";
import { createAdminClient } from "@/lib/supabase/admin";
import { personalise, pickRecipients, WELCOME_TEXT } from "./broadcast";
import { planStarterJodis, sendStarterJodis, STARTER_JODI_ON } from "@/lib/jodi/auto";
import { COLLAB_ASK_ON, MERGED_WELCOME_ON, sendCollabAsks } from "@/lib/collabs/ask";
import { ONE_MESSAGE_MARKERS, WELCOME_HI, welcomeText } from "@/lib/collabs/ask-text";
import { getAdminOverview, type AdminUser } from "./data";
import { ASK_ALL_FROM } from "@/lib/collabs/ask-all";
import { planOneMessage } from "@/lib/collabs/one-message";

/** Also send the collab question to members who got an older welcome but never the question (the 6 Dec switchover gap). */
// OFF 24 Dec: the catch-up ran nightly since 6 Dec, and with the new welcome it could become a second message.
export const CATCH_UP_ON = false;

/** Gives new members a few hours to finish their profile first, so tonight's sign-ups still get it tonight. */
const SETTLE = 3 * 60 * 60 * 1000;

/**
 * Daily: the Peerpop account sends the welcome message to members who joined at least 3 hours before the evening run,
 * still have gaps in their profile and never heard from Peerpop. No email: the
 * one-time "finish your profile" email already covers that.
 */
export function welcomeRecipients(users: AdminUser[], official: Awaited<ReturnType<typeof officialSender>>, now: number) {
  if (!official.id) return [];
  const joinedBefore = new Map(users.map((u) => [u.id, now - Date.parse(u.joined) > SETTLE]));
  return pickRecipients(users, "new", official.id, official.blocked, official.messaged).filter((p) => joinedBefore.get(p.id));
}

export async function sendAutoWelcomes(now: number): Promise<number> {
  const db = createAdminClient();
  const official = await officialSender(db);
  if (!official.id) return 0;
  const { users } = await getAdminOverview(now);
  if (MERGED_WELCOME_ON) {
    // One message for everyone: whoever has no collab question yet gets it, whatever their profile looks like.
    const askedSet = new Set<string>();
    // Paged, so the row cap (1,000 per request) can never make someone look "not asked yet".
    // Old wording (form link) and the 24 Dec wording (no link) both count as "already got it".
    for (const marker of ONE_MESSAGE_MARKERS) {
      for (let from = 0; ; from += 1000) {
        const { data: asked, error: askedError } = await db.from("messages").select("recipient_id").eq("sender_id", official.id).ilike("body", `%${marker}%`).order("id").range(from, from + 999);
        if (askedError) throw askedError;
        for (const m of asked ?? []) askedSet.add(m.recipient_id as string);
        if (!asked || asked.length < 1000) break;
      }
    }
    // Who got any older Peerpop chat, read just for the few people still due (a full list can hit the row cap).
    const dueIds = planOneMessage(users, official.id, official.blocked, new Set(), askedSet, now).welcome.map((p) => p.id).slice(0, 300);
    const { data: old, error: oldError } = dueIds.length
      ? await db.from("messages").select("recipient_id").eq("sender_id", official.id).in("recipient_id", dueIds.slice(0, 300)).limit(1000)
      : { data: [], error: null };
    if (oldError) throw oldError;
    const dueSet = new Set(dueIds);
    const plan = planOneMessage(users.filter((u) => dueSet.has(u.id)), official.id, official.blocked, new Set((old ?? []).map((m) => m.recipient_id as string)), askedSet, now);
    if (plan.welcome.length) {
      const { error } = await db.from("messages").insert(plan.welcome.map((p) => ({ sender_id: official.id, recipient_id: p.id, body: welcomeText(p.name) })));
      if (error) throw error;
    }
    const asks = CATCH_UP_ON ? await sendCollabAsks(db, official.id, plan.ask.filter((p) => Date.parse(p.joined) >= ASK_ALL_FROM).map((p) => ({ id: p.id, name: p.name }))) : 0;
    return plan.welcome.length + asks;
  }
  const people = welcomeRecipients(users, official, now);
  if (people.length === 0) return 0;
  // Worked out before the welcome goes out, since the welcome changes who "never heard from Peerpop".
  const starters = STARTER_JODI_ON && !COLLAB_ASK_ON ? await planStarterJodis(now, people.map((p) => p.id)) : [];
  const { error } = await db
    .from("messages")
    .insert(people.map((p) => ({ sender_id: official.id, recipient_id: p.id, body: personalise(COLLAB_ASK_ON ? WELCOME_HI : WELCOME_TEXT, p.name) })));
  if (error) throw error;
  if (COLLAB_ASK_ON) await sendCollabAsks(db, official.id, people.map((p) => ({ id: p.id, name: p.name })));
  else if (starters.length) await sendStarterJodis(starters).catch((err) => console.error("starter jodi", err));
  return people.length;
}
