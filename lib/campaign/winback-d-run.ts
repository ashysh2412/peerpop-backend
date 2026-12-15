import "server-only";
import { BASICS_EVENTS } from "@/lib/profile/basics-track";
import { missingBasics } from "@/lib/profile/basics";
import { SITE_URL } from "@/lib/email/prefs";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  WINBACK_CAMPAIGN,
  WINBACK_CUTOFF,
  WINBACK_DAILY,
  WINBACK_MIN_OPEN_COLLABS,
  WINBACK_ON,
  WINBACK_QUIET_HOURS,
  firstName,
  winbackEmail,
  winbackLink,
  type WinbackRow,
} from "./winback-d";

type Db = ReturnType<typeof createAdminClient>;
type Candidate = { user_id: string; email: string; display_name: string | null; missing: string[]; created_at: string; emails_off: boolean };

const FROM = "Peerpop <hello@peerpop.in>";
const RESEND = "https://api.resend.com";

function resendKey() {
  return process.env.RESEND_API_KEY?.replace(/\s+/g, "") || null;
}

/** Collabs open right now (not closed, not past their closing date). */
export async function openCollabCount(db: Db, now: number) {
  const { count } = await db.from("collab_posts").select("id", { count: "exact", head: true }).eq("status", "open").gt("closes_at", new Date(now).toISOString());
  return count ?? 0;
}

/** Group D, checked against the live database right now. */
export async function winbackCandidates(db: Db) {
  const { data, error } = await db.rpc("winback_d_candidates", { p_cutoff: WINBACK_CUTOFF });
  if (error) throw error;
  return (data ?? []) as Candidate[];
}

/** Members Peerpop emailed in the last day (email_log also stores non-email events: those are ignored). */
async function emailedRecently(db: Db, now: number) {
  const since = new Date(now - WINBACK_QUIET_HOURS * 3600_000).toISOString();
  const { data } = await db.from("email_log").select("user_id, topic").gte("sent_at", since).limit(20000);
  return new Set((data ?? []).filter((r) => !/^(popup|visit):/.test(r.topic as string)).map((r) => r.user_id as string));
}

/**
 * Everyone who would get the email on the next run, in send order (newest sign-ups first), with the reasons
 * others are left out. Used by both the admin page and the daily run, so the two always agree.
 */
export async function winbackAudience(db: Db, now: number) {
  const [candidates, { data: rows }, recent] = await Promise.all([
    winbackCandidates(db),
    db.from("campaign_sends").select("user_id, status, created_at").eq("campaign", WINBACK_CAMPAIGN).limit(20000),
    emailedRecently(db, now),
  ]);
  // "failed" and long-stuck "queued" rows (a run that was cut off) are tried again; the per-creator
  // idempotency key stops Resend delivering twice if the first try did go out.
  const stuck = (r: { status: string; created_at: string }) => r.status === "queued" && now - Date.parse(r.created_at) > 15 * 60_000;
  const done = new Set((rows ?? []).filter((r) => r.status !== "failed" && !stuck(r)).map((r) => r.user_id as string));
  const emailsOff = candidates.filter((c) => c.emails_off).length;
  const already = candidates.filter((c) => !c.emails_off && done.has(c.user_id)).length;
  const eligible = candidates
    .filter((c) => !c.emails_off && !done.has(c.user_id))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const waitingForQuiet = eligible.filter((c) => recent.has(c.user_id)).length;
  return { eligible, emailsOff, already, waitingForQuiet, recent };
}

/** The "Turn off these emails" token for each member (creates default settings, all on, where missing). */
async function unsubTokens(db: Db, ids: string[]) {
  if (ids.length === 0) return new Map<string, string>();
  const out = new Map<string, string>();
  // 100 at a time: a few hundred ids in one request makes the web address too long and the lookup fails.
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100);
    const { error: upsertError } = await db.from("email_settings").upsert(part.map((user_id) => ({ user_id })), { onConflict: "user_id", ignoreDuplicates: true });
    if (upsertError) throw upsertError;
    const { data, error } = await db.from("email_settings").select("user_id, unsub_token, collabs").in("user_id", part);
    if (error) throw error;
    for (const s of data ?? []) if (s.collabs !== false) out.set(s.user_id as string, s.unsub_token as string);
  }
  return out;
}

/**
 * Sends one email through Resend and returns its id, or null if refused. `scheduledAt` makes Resend hold it
 * until then. The idempotency key (one per creator) means a retry can never deliver it twice.
 */
async function sendOne(email: { to: string; subject: string; html: string; text: string }, idempotencyKey: string, scheduledAt?: string) {
  const key = resendKey();
  if (!key) return null;
  const res = await fetch(`${RESEND}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ from: FROM, ...email, ...(scheduledAt ? { scheduled_at: scheduledAt } : {}) }),
  });
  if (!res.ok) {
    console.error(`Winback email failed with ${res.status}`);
    return null;
  }
  const body = (await res.json().catch(() => null)) as { id?: string } | null;
  return body?.id ?? "";
}

/**
 * Emails the next `limit` creators of Group D, once each (the daily run uses WINBACK_DAILY; the admin's
 * "Schedule for tonight" sends everyone due, held by Resend until `scheduledAt`). Does nothing while the
 * campaign is switched off, when fewer than WINBACK_MIN_OPEN_COLLABS collabs are open, or without Resend.
 */
export async function sendWinbackRun(now: number, { limit = WINBACK_DAILY, scheduledAt }: { limit?: number; scheduledAt?: string } = {}) {
  if (!WINBACK_ON) return { sent: 0, note: "off" };
  if (!resendKey()) return { sent: 0, note: "no email key" };
  const db = createAdminClient();
  if ((await openCollabCount(db, now)) < WINBACK_MIN_OPEN_COLLABS) return { sent: 0, note: "too few open collabs" };

  const { eligible, recent } = await winbackAudience(db, now);
  const pick = eligible.filter((c) => !recent.has(c.user_id)).slice(0, limit);
  const tokens = await unsubTokens(db, pick.map((c) => c.user_id));
  const people = pick.filter((c) => tokens.has(c.user_id));
  if (people.length === 0) return { sent: 0, note: pick.length ? "no unsubscribe links" : "nobody due" };
  const at = scheduledAt && Date.parse(scheduledAt) > Date.now() ? scheduledAt : undefined;

  let sent = 0;
  // 50 at a time: claim them (the unique campaign+creator key means nobody is ever sent it twice), then send 5 at once.
  for (let i = 0; i < people.length; i += 50) {
    const { data: claimed, error } = await db
      .from("campaign_sends")
      .upsert(
        people.slice(i, i + 50).map((c) => ({
          campaign: WINBACK_CAMPAIGN,
          user_id: c.user_id,
          email: c.email,
          first_name: firstName(c.display_name),
          missing: c.missing,
          status: "queued",
          created_at: new Date().toISOString(),
        })),
        { onConflict: "campaign,user_id" },
      )
      .select("id, user_id, email, first_name");
    if (error) throw error;
    const rows = (claimed ?? []) as { id: string; user_id: string; email: string; first_name: string | null }[];
    for (let j = 0; j < rows.length; j += 5) {
      await Promise.all(
        rows.slice(j, j + 5).map(async (r) => {
          const unsubscribe = `${SITE_URL}/email/unsubscribe?t=${tokens.get(r.user_id)}&topic=collabs`;
          const email = { to: r.email, ...winbackEmail({ name: r.first_name, url: winbackLink(SITE_URL, r.id), unsubscribe }) };
          const id = await sendOne(email, `${WINBACK_CAMPAIGN}-${r.id}`, at);
          await db
            .from("campaign_sends")
            .update(id !== null ? { status: "sent", resend_id: id || null, sent_at: at ?? new Date().toISOString() } : { status: "failed" })
            .eq("id", r.id);
          if (id !== null) sent++;
        }),
      );
      // Resend allows 10 requests a second.
      await new Promise((ok) => setTimeout(ok, 700));
    }
  }
  return { sent, note: at ? `scheduled for ${at}` : "ok" };
}

const FINAL = ["opened", "clicked", "bounced", "complained"];

/**
 * Brings the numbers up to date: Resend delivery/open status (up to `limit` emails), who came back to
 * Peerpop after the email, and who now has all three details. Sends nothing.
 */
export async function refreshWinback(now: number, limit = 150) {
  const db = createAdminClient();
  const { data } = await db
    .from("campaign_sends")
    .select("id, user_id, resend_id, sent_at, last_event, clicked_at, returned_at, completed_at")
    .eq("campaign", WINBACK_CAMPAIGN)
    .eq("status", "sent")
    .limit(20000);
  const rows = (data ?? []) as { id: string; user_id: string; resend_id: string | null; sent_at: string; last_event: string | null; clicked_at: string | null; returned_at: string | null; completed_at: string | null }[];
  if (rows.length === 0) return { checked: 0 };

  // 1. Resend status, 5 at a time (Resend allows 10 requests a second). Reading needs a "Full access" key;
  //    the everyday sending key is "Sending access" only, so a separate RESEND_STATUS_KEY is used when set.
  const key = process.env.RESEND_STATUS_KEY?.replace(/\s+/g, "") || resendKey();
  const due = rows
    .filter((r) => r.resend_id && !FINAL.includes(r.last_event ?? "") && now - Date.parse(r.sent_at) < 14 * 86400_000)
    .slice(0, limit);
  let checked = 0;
  if (key) {
    for (let i = 0; i < due.length; i += 5) {
      await Promise.all(
        due.slice(i, i + 5).map(async (r) => {
          const res = await fetch(`${RESEND}/emails/${r.resend_id}`, { headers: { Authorization: `Bearer ${key}` } });
          if (!res.ok) return;
          const body = (await res.json().catch(() => null)) as { last_event?: string } | null;
          if (!body?.last_event) return;
          checked++;
          await db.from("campaign_sends").update({ last_event: body.last_event, checked_at: new Date().toISOString() }).eq("id", r.id);
        }),
      );
      await new Promise((ok) => setTimeout(ok, 600));
    }
  }

  // 2. Came back to Peerpop after the email (a click, a login or any action).
  const { data: back } = await db.rpc("campaign_returns", { p_campaign: WINBACK_CAMPAIGN });
  const firstSeen = new Map(((back ?? []) as { user_id: string; first_seen: string }[]).map((b) => [b.user_id, b.first_seen]));
  for (const r of rows) {
    if (r.returned_at) continue;
    const times = [firstSeen.get(r.user_id), r.clicked_at].filter((t): t is string => !!t).sort();
    if (times.length) await db.from("campaign_sends").update({ returned_at: times[0] }).eq("id", r.id);
  }

  // 3. Now has Instagram/YouTube, category and city. The time is exact when done in the pop-up
  //    (it logs the moment); otherwise it is when this check first noticed.
  const open = rows.filter((r) => !r.completed_at).map((r) => r.user_id);
  for (let i = 0; i < open.length; i += 100) {
    const ids = open.slice(i, i + 100);
    const [{ data: profiles }, { data: accounts }, { data: popup }] = await Promise.all([
      db.from("creator_profiles").select("user_id, city_slug, niches").in("user_id", ids),
      db.from("platform_accounts").select("user_id, platform, url, handle").in("user_id", ids),
      db.from("email_log").select("user_id, sent_at").eq("topic", BASICS_EVENTS.completed).in("user_id", ids),
    ]);
    const popupAt = new Map((popup ?? []).map((p) => [p.user_id as string, p.sent_at as string]));
    for (const p of profiles ?? []) {
      const mine = (accounts ?? []).filter((a) => a.user_id === p.user_id);
      if (missingBasics(p as { city_slug: string | null; niches: string[] | null }, mine).length > 0) continue;
      const row = rows.find((r) => r.user_id === p.user_id)!;
      const viaPopup = popupAt.get(p.user_id as string);
      const at = viaPopup && Date.parse(viaPopup) >= Date.parse(row.sent_at) ? viaPopup : new Date(now).toISOString();
      await db.from("campaign_sends").update({ completed_at: at }).eq("id", row.id);
    }
  }
  return { checked };
}

/** Every row of the campaign, for the admin page numbers. */
export async function winbackRows(db: Db) {
  const { data } = await db
    .from("campaign_sends")
    .select("status, last_event, sent_at, clicked_at, returned_at, completed_at")
    .eq("campaign", WINBACK_CAMPAIGN)
    .limit(20000);
  return (data ?? []) as WinbackRow[];
}

/** Counts a click on the email button (first click only) and says the person came back. */
export async function recordWinbackClick(sendId: string) {
  const db = createAdminClient();
  const at = new Date().toISOString();
  await db.from("campaign_sends").update({ clicked_at: at }).eq("id", sendId).is("clicked_at", null);
  await db.from("campaign_sends").update({ returned_at: at }).eq("id", sendId).is("returned_at", null);
}

/** "Send a test to me": the real email for one real eligible creator, sent only to the admin. */
export async function sendWinbackTest(to: string, now: number, siteUrl = SITE_URL) {
  const key = resendKey();
  if (!key) return "Email isn't set up here (no Resend key), so no test was sent.";
  const db = createAdminClient();
  const { eligible } = await winbackAudience(db, now);
  const sample = eligible[0];
  const email = winbackEmail({
    name: firstName(sample?.display_name),
    // A test link that is not tied to anyone, so it never counts as a click.
    url: `${siteUrl}/c/test`,
    unsubscribe: `${siteUrl}/settings/profile`,
  });
  const res = await fetch(`${RESEND}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to, ...email, subject: `[TEST] ${email.subject}` }),
  });
  return res.ok ? `Test sent to ${to}${sample ? ` (greeting as for ${sample.display_name ?? "a creator"})` : ""}.` : "Resend refused the test. Please try again.";
}
