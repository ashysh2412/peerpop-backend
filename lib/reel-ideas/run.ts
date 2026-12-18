import "server-only";
import { allCreatorAuthUsers } from "@/lib/admin/data";
import { SITE_URL } from "@/lib/email/prefs";
import { sendEmail, sendEmails, type Email } from "@/lib/email/send";
import { createAdminClient } from "@/lib/supabase/admin";
import { REEL_IDEAS_ON, nextIdeaDue, reelIdeaEmail, type ReelIdea } from "./rules";

type Db = ReturnType<typeof createAdminClient>;
const COLS = "id, title, idea, hook, position, published_at, emailed_at, created_at";

export function ideaUrl(id: string) {
  return `${SITE_URL}/reel-ideas?i=${id}&from=email`;
}

/** Every idea for the admin page: queue (in order) and posted (newest first). Null if SQL 37 hasn't been run. */
export async function adminIdeas(db: Db) {
  const { data, error } = await db.from("reel_ideas").select(COLS).order("position").order("created_at");
  if (error) return null;
  const all = (data ?? []) as ReelIdea[];
  return {
    queue: all.filter((i) => !i.published_at),
    posted: all.filter((i) => i.published_at).sort((a, b) => Date.parse(b.published_at!) - Date.parse(a.published_at!)),
  };
}

/** Creators who get the email: confirmed email, a creator profile, not a brand, not Peerpop's own account, "Reel ideas" emails on. */
export async function ideaAudience(db: Db) {
  const [users, profiles, { data: official }] = await Promise.all([
    allCreatorAuthUsers(db),
    allIds(db, "creator_profiles", "user_id, display_name"),
    db.from("official_accounts").select("user_id"),
  ]);
  const names = new Map(profiles.map((p) => [p.user_id as string, (p.display_name as string) ?? ""]));
  const skip = new Set((official ?? []).map((o) => o.user_id as string));
  const people = users
    .filter((u) => u.email && u.email_confirmed_at && names.has(u.id) && !skip.has(u.id))
    .map((u) => ({ user_id: u.id, email: u.email as string, name: names.get(u.id) ?? "" }));
  const tokens = await unsubTokens(db, people.map((p) => p.user_id));
  const on = people.filter((p) => tokens.has(p.user_id)).map((p) => ({ ...p, token: tokens.get(p.user_id)! }));
  return { people: on, turnedOff: people.length - on.length };
}

async function allIds(db: Db, table: string, cols: string) {
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; from < 100_000; from += 1000) {
    const { data, error } = await db.from(table).select(cols).range(from, from + 999);
    if (error || !data) break;
    rows.push(...(data as unknown as Record<string, unknown>[]));
    if (data.length < 1000) break;
  }
  return rows;
}

/** Unsubscribe token for each member whose "Reel ideas" emails are on (creates default settings where missing). */
async function unsubTokens(db: Db, ids: string[]) {
  const out = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100);
    await db.from("email_settings").upsert(part.map((user_id) => ({ user_id })), { onConflict: "user_id", ignoreDuplicates: true });
    const { data, error } = await db.from("email_settings").select("user_id, unsub_token, ideas").in("user_id", part);
    if (error) throw error;
    for (const s of data ?? []) if (s.ideas !== false) out.set(s.user_id as string, s.unsub_token as string);
  }
  return out;
}

/**
 * Emails one posted idea to everyone who hasn't had it yet, 100 per Resend call. Each batch is written to
 * reel_idea_emails before it goes out (and taken back if Resend refuses), so a re-run never emails twice.
 */
export async function emailIdea(db: Db, idea: ReelIdea) {
  const [{ people }, sent] = await Promise.all([ideaAudience(db), allIds(db, "reel_idea_emails", "user_id, idea_id")]);
  const done = new Set(sent.filter((r) => r.idea_id === idea.id).map((r) => r.user_id as string));
  const todo = people.filter((p) => !done.has(p.user_id));
  let count = 0;
  for (let i = 0; i < todo.length; i += 100) {
    const part = todo.slice(i, i + 100);
    // Resend allows a few calls a second.
    if (i > 0) await new Promise((r) => setTimeout(r, 700));
    const { error } = await db.from("reel_idea_emails").insert(part.map((p) => ({ idea_id: idea.id, user_id: p.user_id })));
    if (error) throw error;
    const emails: Email[] = part.map((p) => ({
      to: p.email,
      ...reelIdeaEmail({ name: p.name, idea, url: ideaUrl(idea.id), unsubscribe: `${SITE_URL}/email/unsubscribe?t=${p.token}&topic=ideas` }),
    }));
    if (await sendEmails(emails)) count += part.length;
    else {
      await db.from("reel_idea_emails").delete().eq("idea_id", idea.id).in("user_id", part.map((p) => p.user_id));
      throw new Error("Resend refused a reel idea batch");
    }
  }
  await db.from("reel_ideas").update({ emailed_at: new Date().toISOString() }).eq("id", idea.id);
  return count;
}

/** Posts the first idea in the queue now and emails it. */
export async function postNextIdea(db: Db, now: number) {
  const ideas = await adminIdeas(db);
  const next = ideas?.queue[0];
  if (!next) return { posted: null, emails: 0 };
  const published_at = new Date(now).toISOString();
  const { data, error } = await db.from("reel_ideas").update({ published_at }).eq("id", next.id).is("published_at", null).select("id");
  if (error || !data?.length) return { posted: null, emails: 0 };
  const emails = await emailIdea(db, { ...next, published_at });
  return { posted: next.title, emails };
}

/** The daily 11:30 AM IST run: finish an idea whose email was cut off, else post the next one if 3 days have passed. */
export async function reelIdeaRun(now: number) {
  if (!REEL_IDEAS_ON) return { note: "off" };
  const db = createAdminClient();
  const ideas = await adminIdeas(db);
  if (!ideas) return { note: "SQL 37 not run" };
  const last = ideas.posted[0];
  if (last && !last.emailed_at) return { finished: last.title, emails: await emailIdea(db, last) };
  if (!nextIdeaDue(last?.published_at ?? null, now)) return { note: "not due" };
  return postNextIdea(db, now);
}

/** A sample of the email to one address (the admin's own), logged nowhere. */
export async function sendTestIdea(to: string, name: string, idea: ReelIdea) {
  return sendEmail({ to, ...reelIdeaEmail({ name, idea, url: ideaUrl(idea.id), unsubscribe: `${SITE_URL}/email/unsubscribe` }) });
}
