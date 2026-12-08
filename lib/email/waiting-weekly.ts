import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { markSent, recipientFor, sentRecently, SITE_URL } from "./prefs";
import { sendEmails, type Email } from "./send";
import { simpleEmail } from "./templates";
import { waitingEmailText } from "./waiting-text";

/** Switch for the weekly "creators are waiting for your reply" email. */
export const WAITING_WEEKLY_ON = true;
/** Most of these a day. The daily summary gets what's left of the same 40 (lib/email/digest.ts). */
export const WAITING_WEEKLY_DAILY_MAX = 40;
const TOPIC = "waiting_weekly";
const HOUR = 3600 * 1000;
/** Fresh requests already got their own email; this one is for requests left a day or more. */
const OLDER_THAN = 24 * HOUR;

/**
 * Evening run: one email a week, only to members who have someone waiting on them (a connect
 * request, or "I'm in" on their open collab, a day old or more). Those with the most waiting go
 * first. Nobody gets it twice in 7 days, nor on a day they got the 48-hour collab reminder.
 * Sends no chat messages. Returns how many went out.
 */
export async function emailWaitingWeekly(now: number) {
  if (!WAITING_WEEKLY_ON) return 0;
  const admin = createAdminClient();
  const before = new Date(now - OLDER_THAN).toISOString();
  const [{ data: connects }, { data: interests }, { data: officials }] = await Promise.all([
    admin.from("connections").select("to_user").eq("status", "pending").lte("created_at", before).limit(10000),
    admin
      .from("collab_interests")
      .select("post:collab_posts!inner(author_id, status, closes_at)")
      .eq("status", "pending")
      .lte("created_at", before)
      .limit(10000),
    admin.from("official_accounts").select("user_id"),
  ]);
  const skip = new Set((officials ?? []).map((o) => o.user_id as string));
  const waiting = new Map<string, { connects: number; imIn: number }>();
  const get = (id: string) => waiting.get(id) ?? waiting.set(id, { connects: 0, imIn: 0 }).get(id)!;
  for (const c of connects ?? []) get(c.to_user as string).connects++;
  type Row = { post: { author_id: string; status: string; closes_at: string } };
  for (const i of (interests ?? []) as unknown as Row[]) {
    if (i.post.status === "open" && Date.parse(i.post.closes_at) > now) get(i.post.author_id).imIn++;
  }

  const emails: Email[] = [];
  const sentTo: string[] = [];
  const ranked = [...waiting].filter(([id]) => !skip.has(id)).sort((a, b) => b[1].connects + b[1].imIn - (a[1].connects + a[1].imIn));
  for (const [userId, w] of ranked) {
    if (emails.length >= WAITING_WEEKLY_DAILY_MAX) break;
    if (await sentRecently(admin, userId, TOPIC, 7 * 24 - 2)) continue;
    if (await sentRecently(admin, userId, "collab_waiting", 20)) continue;
    const recipient = await recipientFor(admin, userId, w.imIn > 0 ? "collabs" : "network");
    if (!recipient) continue;
    const t = waitingEmailText(w.connects, w.imIn);
    const body = simpleEmail({
      lead: `${t.lead} ${t.note}`,
      button: { text: "Reply now", url: `${SITE_URL}/home` },
      reason: "You're getting this because creators are waiting for your answer on Peerpop. We send this at most once a week.",
      unsubscribe: recipient.unsubscribe,
    });
    emails.push({ to: recipient.to, subject: t.subject, ...body });
    sentTo.push(userId);
  }
  // One batch call (at most 40), then remember who got it.
  if (!(await sendEmails(emails))) return 0;
  for (const id of sentTo) await markSent(admin, id, TOPIC);
  return emails.length;
}
