import "server-only";
import { allCreatorAuthUsers } from "@/lib/admin/data";
import { SITE_URL } from "@/lib/email/prefs";
import { sendEmail, sendEmails, type Email } from "@/lib/email/send";
import { createAdminClient } from "@/lib/supabase/admin";
import { CREATIVE_IDEAS_LIVE, creativeIdeaEmail, type CreativeIdea } from "./rules";

type Db = ReturnType<typeof createAdminClient>;

/** Every edition, newest number first. Null when SQL 37 hasn't been run. */
export async function allIdeas(db: Db) {
  const { data, error } = await db.from("creative_ideas").select("*").order("edition", { ascending: false });
  if (error) return null;
  return (data ?? []) as CreativeIdea[];
}

export async function getIdea(db: Db, edition: number) {
  const { data } = await db.from("creative_ideas").select("*").eq("edition", edition).maybeSingle();
  return (data as CreativeIdea | null) ?? null;
}

async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = [];
  for (let from = 0; from < 200_000; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error || !data) break;
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
}

/**
 * Who gets the email: creators (not brands, not Peerpop's own account) with a confirmed email and a profile,
 * whose "Creative Ideas" emails are on. Members without saved settings get it, like every other email.
 */
export async function ideaAudience(db: Db) {
  const [users, profiles, { data: official }] = await Promise.all([
    allCreatorAuthUsers(db),
    readAll<{ user_id: string }>((a, b) => db.from("creator_profiles").select("user_id").range(a, b)),
    db.from("official_accounts").select("user_id"),
  ]);
  const has = new Set(profiles.map((p) => p.user_id));
  const skip = new Set((official ?? []).map((o) => o.user_id as string));
  const people = users.filter((u) => u.email && u.email_confirmed_at && has.has(u.id) && !skip.has(u.id)).map((u) => ({ user_id: u.id, email: u.email as string }));
  const tokens = new Map<string, string>();
  for (let i = 0; i < people.length; i += 100) {
    const part = people.slice(i, i + 100).map((p) => p.user_id);
    await db.from("email_settings").upsert(part.map((user_id) => ({ user_id })), { onConflict: "user_id", ignoreDuplicates: true });
    const { data, error } = await db.from("email_settings").select("user_id, unsub_token, ideas").in("user_id", part);
    if (error) throw error;
    for (const s of data ?? []) if (s.ideas !== false) tokens.set(s.user_id as string, s.unsub_token as string);
  }
  const on = people.filter((p) => tokens.has(p.user_id)).map((p) => ({ ...p, token: tokens.get(p.user_id)! }));
  return { people: on, turnedOff: people.length - on.length };
}

/**
 * Emails one published edition to everyone who hasn't had it, 100 per Resend call. Each batch is written to
 * creative_idea_emails first (and taken back if Resend refuses), so nobody ever gets the same edition twice.
 * No reminders: one email per edition, ever.
 */
export async function emailEdition(db: Db, idea: CreativeIdea) {
  if (!CREATIVE_IDEAS_LIVE) return 0;
  const [{ people }, done] = await Promise.all([
    ideaAudience(db),
    readAll<{ user_id: string }>((a, b) => db.from("creative_idea_emails").select("user_id").eq("idea_id", idea.id).range(a, b)),
  ]);
  const already = new Set(done.map((d) => d.user_id));
  const todo = people.filter((p) => !already.has(p.user_id));
  let sent = 0;
  for (let i = 0; i < todo.length; i += 100) {
    const part = todo.slice(i, i + 100);
    if (i > 0) await new Promise((r) => setTimeout(r, 700)); // Resend allows a few calls a second.
    const { error } = await db.from("creative_idea_emails").insert(part.map((p) => ({ idea_id: idea.id, user_id: p.user_id })));
    if (error) throw error;
    const emails: Email[] = part.map((p) => ({
      to: p.email,
      ...creativeIdeaEmail({ idea, unsubscribe: `${SITE_URL}/email/unsubscribe?t=${p.token}&topic=ideas` }),
    }));
    if (await sendEmails(emails)) sent += part.length;
    else {
      await db.from("creative_idea_emails").delete().eq("idea_id", idea.id).in("user_id", part.map((p) => p.user_id));
      throw new Error("Resend refused a Creative Ideas batch");
    }
  }
  await db.from("creative_ideas").update({ emailed_at: new Date().toISOString() }).eq("id", idea.id);
  return sent;
}

/** Publishes an edition now (it replaces the Home card; the one before moves to the archive) and emails it once. */
export async function publishEdition(db: Db, idea: CreativeIdea, now: number) {
  if (!CREATIVE_IDEAS_LIVE) return { ok: false as const, message: "Creative Ideas are switched off until you approve them." };
  const published_at = new Date(now).toISOString();
  const { data, error } = await db
    .from("creative_ideas")
    .update({ status: "published", published_at: idea.published_at ?? published_at, publish_at: null, updated_at: published_at })
    .eq("id", idea.id)
    .neq("status", "published")
    .select("*")
    .maybeSingle();
  if (error || !data) return { ok: false as const, message: "Couldn't publish it." };
  // An edition that was unpublished and published again is never emailed a second time.
  const emails = data.emailed_at ? 0 : await emailEdition(db, data as CreativeIdea);
  return { ok: true as const, emails };
}

/** The daily run (11:30 AM IST): publishes scheduled editions whose time has come, and finishes a cut-off email. */
export async function creativeIdeasRun(now: number) {
  if (!CREATIVE_IDEAS_LIVE) return { note: "off" };
  const db = createAdminClient();
  const ideas = await allIdeas(db);
  if (!ideas) return { note: "SQL 37 not run" };
  const out: string[] = [];
  for (const idea of ideas.filter((i) => i.status === "scheduled" && i.publish_at && Date.parse(i.publish_at) <= now).sort((a, b) => a.edition - b.edition)) {
    const r = await publishEdition(db, idea, now);
    out.push(`#${idea.edition}: ${r.ok ? `published, ${r.emails} emails` : r.message}`);
  }
  for (const idea of ideas.filter((i) => i.status === "published" && !i.emailed_at)) {
    out.push(`#${idea.edition}: finished, ${await emailEdition(db, idea)} emails`);
  }
  return { done: out };
}

/** A sample email to one address (the admin's own). Logged nowhere, counted nowhere. */
export async function sendTestEmail(to: string, idea: CreativeIdea) {
  const email = creativeIdeaEmail({ idea, unsubscribe: `${SITE_URL}/settings/profile#emails` });
  return sendEmail({ to, ...email, subject: `[Test] ${email.subject}` });
}

export type EditionStats = {
  impressions: number;
  cardClicks: number;
  emailsSent: number;
  emailClicks: number;
  gateShown: number;
  completeStarted: number;
  completedViaIdea: number;
  unlocks: number;
  unlocksFromHome: number;
  unlocksFromEmail: number;
  returning: number;
};

/** Per-edition numbers. Each creator counts once per action. */
export async function editionStats(db: Db, idea: CreativeIdea): Promise<EditionStats> {
  const [events, sent] = await Promise.all([
    readAll<{ user_id: string; kind: string; source: string | null; created_at: string }>((a, b) =>
      db.from("creative_idea_events").select("user_id, kind, source, created_at").eq("idea_id", idea.id).range(a, b),
    ),
    db.from("creative_idea_emails").select("user_id", { count: "exact", head: true }).eq("idea_id", idea.id),
  ]);
  const by = (k: string) => events.filter((e) => e.kind === k);
  const gate = new Map(by("gate_shown").map((e) => [e.user_id, e.created_at]));
  const unlocks = by("unlock");
  // Came back for the idea: tapped the card or the email, and had joined before this edition went out.
  const came = [...new Set([...by("card_click"), ...by("email_click"), ...unlocks].map((e) => e.user_id))];
  let returning = 0;
  if (idea.published_at && came.length) {
    for (let i = 0; i < came.length; i += 200) {
      const { count } = await db
        .from("creator_profiles")
        .select("user_id", { count: "exact", head: true })
        .in("user_id", came.slice(i, i + 200))
        .lt("created_at", idea.published_at);
      returning += count ?? 0;
    }
  }
  return {
    impressions: by("impression").length,
    cardClicks: by("card_click").length,
    emailsSent: sent.count ?? 0,
    emailClicks: by("email_click").length,
    gateShown: gate.size,
    completeStarted: by("complete_started").length,
    // The main number: creators who hit the lock with an incomplete profile and later opened the idea.
    completedViaIdea: unlocks.filter((u) => gate.has(u.user_id) && gate.get(u.user_id)! <= u.created_at).length,
    unlocks: unlocks.length,
    unlocksFromHome: unlocks.filter((u) => u.source === "home").length,
    unlocksFromEmail: unlocks.filter((u) => u.source === "email").length,
    returning,
  };
}
