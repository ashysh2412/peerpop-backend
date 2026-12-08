import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { DIGEST_KINDS, digestLines } from "./digest-lines";
import { markSent, recipientFor, sentRecently, SITE_URL } from "./prefs";
import { sendEmails, type Email } from "./send";
import { escapeHtml, simpleEmail } from "./templates";

const DAY_MS = 24 * 3600 * 1000;

/**
 * Once a day: one email per member listing what they missed in the last day (likes, comments,
 * new collab calls, new creators, group news, unread messages). Nobody gets more than one a day,
 * and members with nothing new get nothing.
 */
/** Most summaries a day: leaves room in Resend's free 100 a day for sign-up codes and chat emails. */
export const DIGEST_DAILY_MAX = 40;
/** Real people first: chats, comments and group requests beat likes and collab alerts. */
const WEIGHT: Record<string, number> = { messages: 100, post_comment: 50, group_request: 40, group_accepted: 30, post_like: 10, collab_new: 1 };
const score = (c: Record<string, number>) => Object.entries(c).reduce((s, [k, n]) => s + (WEIGHT[k] ?? 1) * n, 0);

/** `max`: what's left of the day's 40 after the weekly "waiting for your reply" email. */
export async function sendDailyDigest(now: number, max = DIGEST_DAILY_MAX) {
  const admin = createAdminClient();
  const since = new Date(now - DAY_MS).toISOString();
  // Chats from the Peerpop account don't count: members get only ONE automatic message (user, 6 Dec), not an email about it too.
  const { data: officials } = await admin.from("official_accounts").select("user_id");
  const officialIds = (officials ?? []).map((o) => o.user_id as string);
  const [{ data: notes }, { data: unread }] = await Promise.all([
    admin.from("notifications").select("user_id, kind").in("kind", DIGEST_KINDS).is("read_at", null).gte("created_at", since).limit(20000),
    (officialIds.length
      ? admin.from("messages").select("user_id:recipient_id").is("read_at", null).gte("created_at", since).not("sender_id", "in", `(${officialIds.join(",")})`)
      : admin.from("messages").select("user_id:recipient_id").is("read_at", null).gte("created_at", since)
    ).limit(20000),
  ]);
  const counts = new Map<string, Record<string, number>>();
  const bump = (user: string, kind: string) => {
    const c = counts.get(user) ?? {};
    c[kind] = (c[kind] ?? 0) + 1;
    counts.set(user, c);
  };
  for (const n of notes ?? []) bump(n.user_id as string, n.kind as string);
  for (const m of unread ?? []) bump(m.user_id as string, "messages");

  const emails: Email[] = [];
  const sentTo: string[] = [];
  const ranked = [...counts].sort((a, b) => score(b[1]) - score(a[1]));
  for (const [userId, c] of ranked) {
    if (emails.length >= max) break;
    const lines = digestLines(c);
    if (!lines.length || (await sentRecently(admin, userId, "digest", 20))) continue;
    // Got the "waiting for your reply" email tonight: one email from us a day is enough.
    if (await sentRecently(admin, userId, "waiting_weekly", 20)) continue;
    const recipient = await recipientFor(admin, userId, "digest");
    if (!recipient) continue;
    const body = simpleEmail({
      lead: "Here's what you missed on Peerpop today:",
      note: lines.join("\n"),
      button: { text: "See what's new", url: `${SITE_URL}/notifications` },
      reason: "You're getting this daily summary because things happened on Peerpop while you were away.",
      unsubscribe: recipient.unsubscribe,
    });
    // The summary reads better as a list than one quoted paragraph.
    const html = body.html.replace(escapeHtml(lines.join("\n")), lines.map(escapeHtml).join("<br>"));
    emails.push({ to: recipient.to, subject: lines.length === 1 ? `Peerpop: ${lines[0]}` : `Peerpop: ${lines[0]} and more`, text: body.text, html });
    sentTo.push(userId);
  }
  for (let i = 0; i < emails.length; i += 100) {
    if (await sendEmails(emails.slice(i, i + 100))) for (const id of sentTo.slice(i, i + 100)) await markSent(admin, id, "digest");
  }
  return emails.length;
}
