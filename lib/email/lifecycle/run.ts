import "server-only";
import { isAdminEmail } from "@/lib/admin/access";
import { BRAND_DEAL_PREFIX } from "@/lib/email/brand-deal/email";
import { SITE_URL } from "@/lib/email/prefs";
import { getCreatorNews } from "@/lib/news/data";
import { missingBasics } from "@/lib/profile/basics";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  LIFECYCLE_MODE,
  REMINDER_CAMPAIGN,
  TEST_PREFIX,
  WEEKLY_NEW_MEMBER_DAYS,
  WEEKLY_PREFIX,
  WELCOME_CAMPAIGN,
  type LifecycleKind,
  type Member,
  QUIET_HOURS,
  firstName,
  inQuietGap,
  pickDigest,
  reminderWindow,
  weeklyCampaign,
  welcomeAllowed,
} from "./rules";
import { type Links, reminderEmail, weeklyEmail, welcomeEmail } from "./templates";

type Db = ReturnType<typeof createAdminClient>;
type Rendered = { subject: string; html: string; text: string };
type Person = { user_id: string; email: string; first_name: string | null };
type Row = Person & { id: string };

const FROM = "Peerpop <hello@peerpop.in>";
const RESEND = "https://api.resend.com";
const DAY = 86_400_000;
const resendKey = () => process.env.RESEND_API_KEY?.replace(/\s+/g, "") || null;

export const PREFERENCES_URL = `${SITE_URL}/settings/profile#emails`;

/** In "test" mode only these get the automatic emails: admin emails and the founder's own test logins. */
export function isTestAddress(email: string) {
  return isAdminEmail(email) || email.trim().toLowerCase().startsWith("ashysh2412");
}

function allowed(kind: LifecycleKind, email: string) {
  const mode = LIFECYCLE_MODE[kind];
  if (mode === "off") return false;
  return mode === "live" || isTestAddress(email);
}

async function officialIds(db: Db) {
  const { data } = await db.from("official_accounts").select("user_id");
  return new Set((data ?? []).map((o) => o.user_id as string));
}

/** Email settings (creating the default "all on" row where missing): unsubscribe token, and whether these emails are wanted. */
async function settingsFor(db: Db, ids: string[]) {
  const out = new Map<string, { token: string; wants: boolean }>();
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100);
    await db.from("email_settings").upsert(part.map((user_id) => ({ user_id })), { onConflict: "user_id", ignoreDuplicates: true });
    const { data, error } = await db.from("email_settings").select("user_id, unsub_token, digest, updates").in("user_id", part);
    if (error) throw error;
    // Someone who turned off the daily summary before "Peerpop updates" existed doesn't get these either.
    for (const s of data ?? []) out.set(s.user_id as string, { token: s.unsub_token as string, wants: s.updates !== false && s.digest !== false });
  }
  return out;
}

/** Latest non-essential email (any campaign email: welcome, reminder, weekly, admin campaigns) per member in the last 48 hours. */
async function recentNonEssential(db: Db, now: number) {
  const since = new Date(now - QUIET_HOURS * 3_600_000).toISOString();
  const { data } = await db.from("campaign_sends").select("user_id, sent_at, campaign").eq("status", "sent").gte("sent_at", since).limit(50000);
  const out = new Map<string, string>();
  for (const r of data ?? []) {
    if ((r.campaign as string).startsWith(TEST_PREFIX)) continue;
    // Brand deal emails (owner, 25 Dec) go out whenever a brand posts; they don't hold back the welcome, reminder or weekly email.
    if ((r.campaign as string).startsWith(BRAND_DEAL_PREFIX)) continue;
    const prev = out.get(r.user_id as string);
    if (!prev || prev < (r.sent_at as string)) out.set(r.user_id as string, r.sent_at as string);
  }
  return out;
}

/** Members already done for this campaign: sent, or queued in the last 15 minutes (a run in progress). Failed ones are tried again. */
async function doneFor(db: Db, campaign: string, now: number) {
  const { data } = await db.from("campaign_sends").select("user_id, status, created_at").eq("campaign", campaign).limit(50000);
  const busy = (r: { status: string; created_at: string }) => r.status === "sent" || (r.status === "queued" && now - Date.parse(r.created_at) < 15 * 60_000);
  return new Set((data ?? []).filter(busy).map((r) => r.user_id as string));
}

/**
 * Claims each member in campaign_sends (unique per campaign and member, so a member is never emailed twice),
 * sends up to 100 per Resend batch, and logs sent / failed with Resend's id.
 */
export async function sendCampaign(db: Db, campaign: string, people: Person[], render: (row: Row) => Rendered) {
  const key = resendKey();
  if (!key || people.length === 0) return { sent: 0, failed: 0 };
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < people.length; i += 100) {
    const part = people.slice(i, i + 100);
    const { data: claimed, error } = await db
      .from("campaign_sends")
      .upsert(
        part.map((p) => ({ campaign, user_id: p.user_id, email: p.email, first_name: p.first_name, status: "queued", created_at: new Date().toISOString() })),
        { onConflict: "campaign,user_id" },
      )
      .select("id, user_id, email, first_name");
    if (error) throw error;
    const rows = (claimed ?? []) as Row[];
    if (!rows.length) continue;
    const tag = campaign.replace(/[^\w-]/g, "_");
    const res = await fetch(`${RESEND}/emails/batch`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `${tag}-${rows[0].id}` },
      body: JSON.stringify(rows.map((r) => ({ from: FROM, to: r.email, ...render(r) }))),
    });
    const body = (await res.json().catch(() => null)) as { data?: { id: string }[]; message?: string } | null;
    const ids = res.ok ? (body?.data ?? []) : [];
    // Resend's reason is kept on the row (it never contains the key), so Admin → Emails shows why a send failed.
    const why = `send failed (${res.status}${body?.message ? `: ${String(body.message).slice(0, 120)}` : ""})`;
    if (!res.ok) console.error(`Lifecycle email batch (${campaign}) ${why}`);
    const at = new Date().toISOString();
    await Promise.all(
      rows.map((r, j) =>
        db
          .from("campaign_sends")
          .update(ids[j] ? { status: "sent", resend_id: ids[j].id, sent_at: at } : { status: "failed", last_event: why })
          .eq("id", r.id),
      ),
    );
    sent += rows.filter((_, j) => ids[j]).length;
    failed += rows.filter((_, j) => !ids[j]).length;
    if (i + 100 < people.length) await new Promise((ok) => setTimeout(ok, 1000));
  }
  return { sent, failed };
}

const track = (id: string, to?: string) => `${SITE_URL}/c/${id}${to ? `?to=${to}` : ""}`;
const unsubLink = (token: string | undefined, id: string) => (token ? `${SITE_URL}/email/unsubscribe?t=${token}&topic=updates&s=${id}` : undefined);

/** Why a member would NOT get the welcome email right now, or null when it should go. Shared by sending and Admin. */
function welcomeBlock(x: { email: string | null | undefined; authCreated: string | null | undefined; official: boolean; hasProfile: boolean; done: boolean }, now: number) {
  if (!x.email) return "no email address";
  if (!x.hasProfile) return "no profile yet";
  if (x.official) return "Peerpop account";
  if (x.done) return "already sent";
  if (!x.authCreated || !welcomeAllowed(x.authCreated, now)) return `account is older than 2 days (made ${x.authCreated?.slice(0, 10) ?? "?"})`;
  if (!allowed("welcome", x.email)) return LIFECYCLE_MODE.welcome === "off" ? "welcome email is off" : "test mode: not one of your own emails";
  return null;
}

/** 2. Welcome email, right after sign-up (called when a brand-new profile is made). Once per account, never for older accounts. */
export async function sendWelcomeEmail(userId: string, now: number) {
  if (LIFECYCLE_MODE.welcome === "off") return false;
  const db = createAdminClient();
  const [{ data: auth }, { data: profile }, officials, done] = await Promise.all([
    db.auth.admin.getUserById(userId),
    db.from("creator_profiles").select("display_name").eq("user_id", userId).maybeSingle(),
    officialIds(db),
    doneFor(db, WELCOME_CAMPAIGN, now),
  ]);
  const email = auth?.user?.email;
  const block = welcomeBlock({ email, authCreated: auth?.user?.created_at, official: officials.has(userId), hasProfile: !!profile, done: done.has(userId) }, now);
  if (block || !email || !profile) {
    console.log(`welcome email skipped: ${block}`);
    return false;
  }
  const first_name = firstName(profile.display_name as string | null);
  try {
    const settings = await settingsFor(db, [userId]);
    const { sent } = await sendCampaign(db, WELCOME_CAMPAIGN, [{ user_id: userId, email, first_name }], (r) =>
      welcomeEmail(r.first_name, { cta: track(r.id), preferences: PREFERENCES_URL, unsubscribe: unsubLink(settings.get(userId)?.token, r.id) }),
    );
    return sent > 0;
  } catch (err) {
    // Leave a "failed" row with the reason, so Admin → Emails shows it and the hourly run tries again.
    const reason = err instanceof Error ? err.message : String(err);
    await db
      .from("campaign_sends")
      .upsert({ campaign: WELCOME_CAMPAIGN, user_id: userId, email, first_name, status: "failed", last_event: `error: ${reason.slice(0, 140)}` }, { onConflict: "campaign,user_id" });
    throw err;
  }
}

/** Admin → Emails: everyone whose profile was made in the last 2 days, and what happens with their welcome email. */
export async function recentSignupsWelcome(db: Db, now: number) {
  const since = new Date(now - 2 * DAY).toISOString();
  const [{ data: fresh }, { data: rows }, officials] = await Promise.all([
    db.from("creator_profiles").select("user_id, display_name, created_at").gte("created_at", since).order("created_at", { ascending: false }).limit(30),
    db.from("campaign_sends").select("user_id, status, last_event").eq("campaign", WELCOME_CAMPAIGN).limit(50000),
    officialIds(db),
  ]);
  const sendOf = new Map((rows ?? []).map((r) => [r.user_id as string, r]));
  const out = [];
  for (const p of fresh ?? []) {
    const { data: auth } = await db.auth.admin.getUserById(p.user_id as string);
    const send = sendOf.get(p.user_id as string);
    const block = welcomeBlock(
      { email: auth?.user?.email, authCreated: auth?.user?.created_at, official: officials.has(p.user_id as string), hasProfile: true, done: send?.status === "sent" },
      now,
    );
    out.push({
      email: auth?.user?.email ?? "(no email)",
      joined: p.created_at as string,
      status: send ? `${send.status}${send.last_event ? ` (${send.last_event})` : ""}` : block ? `not sent: ${block}` : "not sent yet: will go in the next hourly run",
    });
  }
  return out;
}

/**
 * Backup for the welcome email (hourly): anyone whose profile was made in the last 2 days and who has no sent
 * welcome email yet gets it now. sendWelcomeEmail checks everything again, so it's still once per account.
 */
export async function runWelcomeBackup(now: number) {
  if (LIFECYCLE_MODE.welcome === "off") return 0;
  const db = createAdminClient();
  const since = new Date(now - 2 * DAY).toISOString();
  const [{ data: fresh }, done] = await Promise.all([
    db.from("creator_profiles").select("user_id").gte("created_at", since).limit(2000),
    doneFor(db, WELCOME_CAMPAIGN, now),
  ]);
  let sent = 0;
  for (const p of fresh ?? []) {
    if (done.has(p.user_id as string)) continue;
    if (await sendWelcomeEmail(p.user_id as string, now).catch((err) => console.error("welcome backup", err))) sent++;
  }
  return sent;
}

/**
 * 3. Profile reminder: once, from 72 hours after sign-up, only if the profile is still missing city, category or
 * Instagram/YouTube (the same check as the Home popup and the Get Started link). Only for members who got the welcome
 * email, so existing members never get it. Waits for the 48-hour gap if needed, up to day 7.
 */
export async function runProfileReminders(now: number) {
  if (LIFECYCLE_MODE.reminder === "off") return { sent: 0, failed: 0, waiting: 0 };
  const db = createAdminClient();
  const from = new Date(now - 7 * DAY).toISOString();
  const { data: welcomed } = await db.from("campaign_sends").select("user_id, email, first_name").eq("campaign", WELCOME_CAMPAIGN).gte("created_at", from).limit(5000);
  const ids = (welcomed ?? []).map((w) => w.user_id as string);
  if (!ids.length) return { sent: 0, failed: 0, waiting: 0 };
  const [{ data: profiles }, { data: platforms }, done, recent, settings] = await Promise.all([
    db.from("creator_profiles").select("user_id, created_at, city_slug, niches").in("user_id", ids),
    db.from("platform_accounts").select("user_id, platform, url, handle").in("user_id", ids),
    doneFor(db, REMINDER_CAMPAIGN, now),
    recentNonEssential(db, now),
    settingsFor(db, ids),
  ]);
  const byUser = new Map((profiles ?? []).map((p) => [p.user_id as string, p]));
  const people: Person[] = [];
  let waiting = 0;
  for (const w of welcomed ?? []) {
    const id = w.user_id as string;
    const p = byUser.get(id);
    if (!p || done.has(id) || !reminderWindow(p.created_at as string, now) || !allowed("reminder", w.email as string)) continue;
    if (!settings.get(id)?.wants) continue;
    const accounts = (platforms ?? []).filter((a) => a.user_id === id) as { platform: string; url: string | null; handle: string | null }[];
    if (missingBasics(p as { city_slug: string | null; niches: string[] | null }, accounts).length === 0) continue;
    if (inQuietGap(recent.get(id), now)) {
      waiting++;
      continue;
    }
    people.push({ user_id: id, email: w.email as string, first_name: (w.first_name as string | null) ?? null });
  }
  const result = await sendCampaign(db, REMINDER_CAMPAIGN, people, (r) =>
    reminderEmail(r.first_name, { cta: track(r.id), preferences: PREFERENCES_URL, unsubscribe: unsubLink(settings.get(r.user_id)?.token, r.id) }),
  );
  return { ...result, waiting };
}

async function allEmails(db: Db) {
  const out = new Map<string, string>();
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    for (const u of data.users) if (u.email) out.set(u.id, u.email);
    if (data.users.length < 1000) break;
  }
  return out;
}

/** Current Creator Industry items (published, deals still open, events not over). */
async function currentNews(db: Db, now: number) {
  return getCreatorNews(db as unknown as Parameters<typeof getCreatorNews>[0], now, null);
}

/**
 * 4. Weekly Creator Industry email: at most one per member per week (Mon 10:45 AM IST; Tue-Thu for members who were
 * inside the 48-hour gap on Monday, then that week is skipped). Never empty, nothing expired, nobody in their first week.
 */
export async function runWeeklyDigest(now: number) {
  const none = { sent: 0, failed: 0, waiting: 0, note: "" };
  if (LIFECYCLE_MODE.weekly === "off") return { ...none, note: "off" };
  const db = createAdminClient();
  const bundle = await currentNews(db, now);
  if (!pickDigest(bundle, { city: null, niches: [], platforms: [] }, now)) return { ...none, note: "not enough current news this week" };
  const campaign = weeklyCampaign(now);
  const [{ data: profiles }, { data: platforms }, emails, officials, done, recent] = await Promise.all([
    db.from("creator_profiles").select("user_id, display_name, city_slug, niches, created_at").limit(50000),
    db.from("platform_accounts").select("user_id, platform").limit(50000),
    allEmails(db),
    officialIds(db),
    doneFor(db, campaign, now),
    recentNonEssential(db, now),
  ]);
  const platformsOf = new Map<string, string[]>();
  for (const a of platforms ?? []) platformsOf.set(a.user_id as string, [...(platformsOf.get(a.user_id as string) ?? []), a.platform as string]);
  const candidates = (profiles ?? []).filter((p) => {
    const email = emails.get(p.user_id as string);
    return (
      !!email &&
      !officials.has(p.user_id as string) &&
      !done.has(p.user_id as string) &&
      now - Date.parse(p.created_at as string) >= WEEKLY_NEW_MEMBER_DAYS * DAY &&
      allowed("weekly", email)
    );
  });
  const settings = await settingsFor(db, candidates.map((p) => p.user_id as string));
  const people: (Person & { member: Member })[] = [];
  let waiting = 0;
  for (const p of candidates) {
    const id = p.user_id as string;
    if (!settings.get(id)?.wants) continue;
    if (inQuietGap(recent.get(id), now)) {
      waiting++;
      continue;
    }
    people.push({
      user_id: id,
      email: emails.get(id)!,
      first_name: firstName(p.display_name as string | null),
      member: { city: (p.city_slug as string | null) ?? null, niches: (p.niches as string[] | null) ?? [], platforms: platformsOf.get(id) ?? [] },
    });
  }
  const memberOf = new Map(people.map((p) => [p.user_id, p.member]));
  const result = await sendCampaign(db, campaign, people, (r) => {
    const digest = pickDigest(bundle, memberOf.get(r.user_id)!, now)!;
    return weeklyEmail(r.first_name, digest, now, {
      cta: track(r.id, "all"),
      section: (s) => track(r.id, s),
      preferences: PREFERENCES_URL,
      unsubscribe: unsubLink(settings.get(r.user_id)?.token, r.id),
    });
  });
  return { ...result, waiting, note: campaign };
}

/** "Send a test to me": the real email with the admin's own name and real current news; links don't count as clicks. */
export async function sendLifecycleTest(kind: LifecycleKind, to: string, userId: string, now: number) {
  const key = resendKey();
  if (!key) return "Email isn't set up here (no Resend key), so no test was sent.";
  const db = createAdminClient();
  const [{ data: profile }, { data: platforms }] = await Promise.all([
    db.from("creator_profiles").select("display_name, city_slug, niches").eq("user_id", userId).maybeSingle(),
    db.from("platform_accounts").select("platform").eq("user_id", userId),
  ]);
  const name = firstName((profile?.display_name as string | null) ?? null);
  const links: Links = { cta: `${SITE_URL}/start`, preferences: PREFERENCES_URL, unsubscribe: PREFERENCES_URL };
  let email: Rendered;
  if (kind === "welcome") email = welcomeEmail(name, links);
  else if (kind === "reminder") email = reminderEmail(name, { ...links, cta: `${SITE_URL}/settings/profile` });
  else {
    const member = { city: (profile?.city_slug as string | null) ?? null, niches: (profile?.niches as string[] | null) ?? [], platforms: (platforms ?? []).map((p) => p.platform as string) };
    const digest = pickDigest(await currentNews(db, now), member, now);
    if (!digest) return "Not enough current Creator Industry items this week, so the weekly email would not be sent. Publish more in Admin → Creator News.";
    email = weeklyEmail(name, digest, now, { ...links, cta: `${SITE_URL}/news`, section: (s) => `${SITE_URL}/news?show=${s}` });
  }
  const res = await fetch(`${RESEND}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to, ...email, subject: `[TEST] ${email.subject}` }),
  });
  return res.ok ? `Test sent to ${to}.` : "Resend refused the test. Please try again.";
}

export type LifecycleStats = {
  kind: LifecycleKind;
  sent: number;
  failed: number;
  delivered: number;
  bounced: number;
  opened: number;
  clicked: number;
  unsubscribed: number;
  cameBack: number;
  /** Welcome / reminder: how many now have city, category and Instagram/YouTube. */
  profileDone: number | null;
};

type SendRow = { campaign: string; user_id: string; status: string; sent_at: string | null; last_event: string | null; opened_at: string | null; clicked_at: string | null; unsubscribed_at: string | null };

/** Numbers for Admin → Emails. "Came back" = signed in or did anything on Peerpop within 7 days after the email. */
export async function lifecycleStats(db: Db): Promise<LifecycleStats[]> {
  const { data } = await db
    .from("campaign_sends")
    .select("campaign, user_id, status, sent_at, last_event, opened_at, clicked_at, unsubscribed_at")
    .or(`campaign.eq.${WELCOME_CAMPAIGN},campaign.eq.${REMINDER_CAMPAIGN},campaign.like.${WEEKLY_PREFIX}%`)
    .limit(50000);
  const rows = (data ?? []) as SendRow[];
  const campaigns = [...new Set(rows.filter((r) => r.status === "sent").map((r) => r.campaign))];
  const back = new Set<string>();
  for (const c of campaigns) {
    const { data: ret } = await db.rpc("campaign_returns", { p_campaign: c });
    const sentAt = new Map(rows.filter((r) => r.campaign === c).map((r) => [r.user_id, r.sent_at]));
    for (const x of (ret ?? []) as { user_id: string; first_seen: string }[]) {
      const s = sentAt.get(x.user_id);
      if (s && Date.parse(x.first_seen) - Date.parse(s) < 7 * DAY) back.add(`${c}|${x.user_id}`);
    }
  }
  const onboard = [...new Set(rows.filter((r) => !r.campaign.startsWith(WEEKLY_PREFIX)).map((r) => r.user_id))];
  const done = new Set<string>();
  for (let i = 0; i < onboard.length; i += 100) {
    const part = onboard.slice(i, i + 100);
    const [{ data: ps }, { data: pa }] = await Promise.all([
      db.from("creator_profiles").select("user_id, city_slug, niches").in("user_id", part),
      db.from("platform_accounts").select("user_id, platform, url, handle").in("user_id", part),
    ]);
    for (const p of ps ?? []) {
      const accounts = (pa ?? []).filter((a) => a.user_id === p.user_id) as { platform: string; url: string | null; handle: string | null }[];
      if (missingBasics(p as { city_slug: string | null; niches: string[] | null }, accounts).length === 0) done.add(p.user_id as string);
    }
  }
  const make = (kind: LifecycleKind, match: (c: string) => boolean): LifecycleStats => {
    const all = rows.filter((r) => match(r.campaign));
    const sent = all.filter((r) => r.status === "sent");
    return {
      kind,
      sent: sent.length,
      failed: all.filter((r) => r.status === "failed").length,
      delivered: sent.filter((r) => /delivered|opened|clicked/.test(r.last_event ?? "") || r.opened_at || r.clicked_at).length,
      bounced: sent.filter((r) => /bounced|complained/.test(r.last_event ?? "")).length,
      opened: sent.filter((r) => r.opened_at || r.clicked_at).length,
      clicked: sent.filter((r) => r.clicked_at).length,
      unsubscribed: sent.filter((r) => r.unsubscribed_at).length,
      cameBack: sent.filter((r) => back.has(`${r.campaign}|${r.user_id}`)).length,
      profileDone: kind === "weekly" ? null : sent.filter((r) => done.has(r.user_id)).length,
    };
  };
  return [make("welcome", (c) => c === WELCOME_CAMPAIGN), make("reminder", (c) => c === REMINDER_CAMPAIGN), make("weekly", (c) => c.startsWith(WEEKLY_PREFIX))];
}

/** The latest sends of the three emails, newest first, for Admin → Emails (to check a test quickly). */
export async function recentLifecycleSends(db: Db, limit = 15) {
  const { data } = await db
    .from("campaign_sends")
    .select("campaign, email, status, last_event, created_at, sent_at, opened_at, clicked_at")
    .or(`campaign.eq.${WELCOME_CAMPAIGN},campaign.eq.${REMINDER_CAMPAIGN},campaign.like.${WEEKLY_PREFIX}%`)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as { campaign: string; email: string; status: string; last_event: string | null; created_at: string; sent_at: string | null; opened_at: string | null; clicked_at: string | null }[];
}
