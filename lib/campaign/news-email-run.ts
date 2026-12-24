import "server-only";
import { SITE_URL } from "@/lib/email/prefs";
import { createAdminClient } from "@/lib/supabase/admin";
import { NEWS_CAMPAIGN, newsEmail } from "./news-email";
import { firstName } from "./winback-d";

type Db = ReturnType<typeof createAdminClient>;
type Person = { user_id: string; email: string; display_name: string | null; created_at: string };

const FROM = "Peerpop <hello@peerpop.in>";
const RESEND = "https://api.resend.com";
const resendKey = () => process.env.RESEND_API_KEY?.replace(/\s+/g, "") || null;

/**
 * Everyone who gets the Creator News email: every creator with an email address, except the Peerpop
 * account, the founder's own logins, anyone who turned any Peerpop email off, and anyone already sent it.
 */
export async function newsAudience(db: Db) {
  const users: { id: string; email: string; created_at: string }[] = [];
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    for (const u of data.users) if (u.email) users.push({ id: u.id, email: u.email, created_at: u.created_at });
    if (data.users.length < 1000) break;
  }
  const [{ data: profiles }, { data: official }, { data: settings }, { data: sends }] = await Promise.all([
    db.from("creator_profiles").select("user_id, display_name").limit(50000),
    db.from("official_accounts").select("user_id"),
    db.from("email_settings").select("user_id, messages, network, collabs, digest").limit(50000),
    db.from("campaign_sends").select("user_id, status").eq("campaign", NEWS_CAMPAIGN).limit(50000),
  ]);
  const names = new Map((profiles ?? []).map((p) => [p.user_id as string, (p.display_name as string | null) ?? null]));
  const skip = new Set((official ?? []).map((o) => o.user_id as string));
  const off = new Set((settings ?? []).filter((s) => !(s.messages && s.network && s.collabs && s.digest)).map((s) => s.user_id as string));
  const done = new Set((sends ?? []).filter((s) => s.status !== "failed").map((s) => s.user_id as string));
  let emailsOff = 0;
  let already = 0;
  const eligible: Person[] = [];
  for (const u of users) {
    if (!names.has(u.id) || skip.has(u.id) || u.email.toLowerCase().startsWith("ashysh2412")) continue;
    if (off.has(u.id)) emailsOff++;
    else if (done.has(u.id)) already++;
    else eligible.push({ user_id: u.id, email: u.email, display_name: names.get(u.id) ?? null, created_at: u.created_at });
  }
  return { eligible, emailsOff, already };
}

/** "Turn off these emails" links (the daily-summary topic), creating default settings where missing. */
async function unsubTokens(db: Db, ids: string[]) {
  const out = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100);
    await db.from("email_settings").upsert(part.map((user_id) => ({ user_id })), { onConflict: "user_id", ignoreDuplicates: true });
    const { data, error } = await db.from("email_settings").select("user_id, unsub_token").in("user_id", part);
    if (error) throw error;
    for (const s of data ?? []) out.set(s.user_id as string, s.unsub_token as string);
  }
  return out;
}

/**
 * Sends the email to everyone in the audience, once each, 100 per Resend batch request. Each member is
 * claimed in campaign_sends first (unique per campaign), so pressing twice never emails anyone twice.
 */
export async function sendNewsEmail() {
  if (!resendKey()) return { sent: 0, failed: 0, note: "no email key" };
  const db = createAdminClient();
  const { eligible } = await newsAudience(db);
  if (eligible.length === 0) return { sent: 0, failed: 0, note: "nobody due" };
  const tokens = await unsubTokens(db, eligible.map((p) => p.user_id));
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < eligible.length; i += 100) {
    const part = eligible.slice(i, i + 100);
    const { data: claimed, error } = await db
      .from("campaign_sends")
      .upsert(
        part.map((p) => ({ campaign: NEWS_CAMPAIGN, user_id: p.user_id, email: p.email, first_name: firstName(p.display_name), status: "queued", created_at: new Date().toISOString() })),
        { onConflict: "campaign,user_id" },
      )
      .select("id, user_id, email, first_name");
    if (error) throw error;
    const rows = (claimed ?? []) as { id: string; user_id: string; email: string; first_name: string | null }[];
    const emails = rows.map((r) => ({
      from: FROM,
      to: r.email,
      ...newsEmail({
        name: r.first_name,
        url: `${SITE_URL}/c/${r.id}`,
        unsubscribe: tokens.has(r.user_id) ? `${SITE_URL}/email/unsubscribe?t=${tokens.get(r.user_id)}&topic=digest` : undefined,
      }),
    }));
    const res = await fetch(`${RESEND}/emails/batch`, {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey()}`, "Content-Type": "application/json", "Idempotency-Key": `${NEWS_CAMPAIGN}-${rows[0]?.id}` },
      body: JSON.stringify(emails),
    });
    const body = (await res.json().catch(() => null)) as { data?: { id: string }[] } | null;
    const ids = res.ok ? (body?.data ?? []) : [];
    const at = new Date().toISOString();
    await Promise.all(
      rows.map((r, j) =>
        db
          .from("campaign_sends")
          .update(ids[j] ? { status: "sent", resend_id: ids[j].id, sent_at: at } : { status: "failed" })
          .eq("id", r.id),
      ),
    );
    if (!res.ok) console.error(`Creator News batch failed with ${res.status}`);
    sent += rows.filter((_, j) => ids[j]).length;
    failed += rows.filter((_, j) => !ids[j]).length;
    // Resend allows a few requests a second; one batch every second is plenty gentle.
    await new Promise((ok) => setTimeout(ok, 1000));
  }
  return { sent, failed, note: "ok" };
}

/** "Send a test to me": the real email, only to the admin, with a link that never counts as a click. */
export async function sendNewsTest(to: string, siteUrl = SITE_URL) {
  const key = resendKey();
  if (!key) return "Email isn't set up here (no Resend key), so no test was sent.";
  const email = newsEmail({ name: null, url: `${siteUrl}/news?from=email-test`, unsubscribe: `${siteUrl}/settings/profile` });
  const res = await fetch(`${RESEND}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to, ...email, subject: `[TEST] ${email.subject}` }),
  });
  return res.ok ? `Test sent to ${to}.` : "Resend refused the test. Please try again.";
}

/** Marks who came back to Peerpop after the email (a click, a login or any action). Sends nothing. */
export async function refreshNewsReturns() {
  const db = createAdminClient();
  const { data } = await db.from("campaign_sends").select("id, user_id, clicked_at, returned_at").eq("campaign", NEWS_CAMPAIGN).eq("status", "sent").limit(50000);
  const { data: back } = await db.rpc("campaign_returns", { p_campaign: NEWS_CAMPAIGN });
  const firstSeen = new Map(((back ?? []) as { user_id: string; first_seen: string }[]).map((b) => [b.user_id, b.first_seen]));
  let marked = 0;
  for (const r of (data ?? []) as { id: string; user_id: string; clicked_at: string | null; returned_at: string | null }[]) {
    if (r.returned_at) continue;
    const times = [firstSeen.get(r.user_id), r.clicked_at].filter((t): t is string => !!t).sort();
    if (!times.length) continue;
    await db.from("campaign_sends").update({ returned_at: times[0] }).eq("id", r.id);
    marked++;
  }
  return marked;
}

/** Numbers for the admin page. */
export async function newsEmailStats(db: Db) {
  const { data } = await db.from("campaign_sends").select("status, sent_at, clicked_at, returned_at").eq("campaign", NEWS_CAMPAIGN).limit(50000);
  const rows = (data ?? []) as { status: string; sent_at: string | null; clicked_at: string | null; returned_at: string | null }[];
  const sent = rows.filter((r) => r.status === "sent");
  return {
    sent: sent.length,
    failed: rows.filter((r) => r.status === "failed").length,
    clicked: sent.filter((r) => r.clicked_at).length,
    returned: sent.filter((r) => r.returned_at).length,
    firstSent: sent.map((r) => r.sent_at).filter((t): t is string => !!t).sort()[0] ?? null,
  };
}
