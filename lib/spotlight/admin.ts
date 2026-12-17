import "server-only";
import { officialSender } from "@/lib/admin/official";
import { SITE_URL, recipientFor } from "@/lib/email/prefs";
import { sendEmail } from "@/lib/email/send";
import { spotlightEmail } from "@/lib/email/spotlight";
import { createAdminClient } from "@/lib/supabase/admin";
import { PIN_DAYS, firstName, postBody, recentSpotlightDays, type SpotlightPlatform } from "./rules";

type Admin = ReturnType<typeof createAdminClient>;

export type SpotlightEvent = {
  id: string;
  title: string;
  category: string;
  description: string;
  platform: SpotlightPlatform | null;
  target_count: number;
  status: "draft" | "scheduled" | "published";
  publish_at: string | null;
  published_at: string | null;
  post_id: string | null;
  notified_at: string | null;
  created_at: string;
  /** Weekly editions (SQL 34). Older Spotlights read as "audience" with no number. */
  kind: "audience" | "edition";
  edition: number | null;
  tagline: string;
  bell_featured: string | null;
  bell_everyone: string | null;
};

export type AdminAward = {
  id: string;
  user_id: string;
  platform: SpotlightPlatform | null;
  follower_count: number | null;
  count_source: "verified" | "admin_checked";
  awarded_at: string | null;
  status: "active" | "revoked";
  email_status: "pending" | "sending" | "sent" | "failed" | "skipped";
  notified_at: string | null;
  handle: string;
  display_name: string;
  photo_path: string | null;
  niches: string[];
  specialisation: string | null;
  intro: string | null;
  video_id: string | null;
  bio: string | null;
  skills: string[];
};

export type Candidate = {
  user_id: string;
  handle: string;
  display_name: string;
  photo_path: string | null;
  niches: string[];
  account_handle: string | null;
  followers: number;
  verified: boolean;
  /** Days since their last Spotlight, when it was less than 60 days ago. */
  recent_days: number | null;
};

const EVENT_COLS = "id, title, category, description, platform, target_count, status, publish_at, published_at, post_id, notified_at, created_at";
const EDITION_COLS = `${EVENT_COLS}, kind, edition, tagline, bell_featured, bell_everyone`;

function withDefaults(e: Partial<SpotlightEvent>): SpotlightEvent {
  return { ...(e as SpotlightEvent), kind: e.kind ?? "audience", edition: e.edition ?? null, tagline: e.tagline ?? "", bell_featured: e.bell_featured ?? null, bell_everyone: e.bell_everyone ?? null };
}

/** True when SQL 34 (weekly editions) has been run. */
export async function editionsReady(db: Admin = createAdminClient()) {
  const { error } = await db.from("spotlight_events").select("kind").limit(1);
  return !error;
}

export async function listEvents(db: Admin = createAdminClient()) {
  let { data, error }: { data: unknown[] | null; error: unknown } = await db.from("spotlight_events").select(EDITION_COLS).order("created_at", { ascending: false }).limit(100);
  if (error) ({ data, error } = await db.from("spotlight_events").select(EVENT_COLS).order("created_at", { ascending: false }).limit(100));
  if (error) return null; // SQL 27 not run yet
  return ((data ?? []) as Partial<SpotlightEvent>[]).map(withDefaults);
}

export async function getEvent(id: string, db: Admin = createAdminClient()) {
  const first = await db.from("spotlight_events").select(EDITION_COLS).eq("id", id).maybeSingle();
  const data: unknown = first.error ? (await db.from("spotlight_events").select(EVENT_COLS).eq("id", id).maybeSingle()).data : first.data;
  return data ? withDefaults(data as Partial<SpotlightEvent>) : null;
}

/** The next edition number (1 for the first). */
export async function nextEdition(db: Admin = createAdminClient()) {
  const { data } = await db.from("spotlight_events").select("edition").not("edition", "is", null).order("edition", { ascending: false }).limit(1);
  return ((data?.[0]?.edition as number | undefined) ?? 0) + 1;
}

/**
 * Publishing sends real bells and emails, and previews share the live database. So publishing
 * only works on the live site (www.peerpop.in), never on a preview or a local copy.
 */
export function canPublishHere() {
  return process.env.VERCEL_ENV === "production";
}

export async function getAwards(eventId: string, db: Admin = createAdminClient()): Promise<AdminAward[]> {
  const COLS = "id, user_id, platform, follower_count, count_source, awarded_at, status, email_status, notified_at, created_at, profile:creator_profiles(handle, display_name, photo_path, niches, bio, skills)";
  const read = (editions: boolean) =>
    db
      .from("spotlight_awards")
      .select(editions ? `${COLS}, specialisation, intro, video_id` : COLS)
      .eq("event_id", eventId)
      .order("created_at");
  const first = await read(true);
  const data = first.error ? (await read(false)).data : first.data;
  type Row = Omit<AdminAward, "handle" | "display_name" | "photo_path" | "niches" | "bio" | "skills" | "specialisation" | "intro" | "video_id"> & {
    specialisation?: string | null;
    intro?: string | null;
    video_id?: string | null;
    profile: { handle: string; display_name: string; photo_path: string | null; niches: string[] | null; bio: string | null; skills: string[] | null } | null;
  };
  return ((data ?? []) as unknown as Row[])
    .filter((r) => r.profile)
    .map(({ profile, ...r }) => ({
      ...r,
      follower_count: r.follower_count === null ? null : Number(r.follower_count),
      specialisation: r.specialisation ?? null,
      intro: r.intro ?? null,
      video_id: r.video_id ?? null,
      handle: profile!.handle,
      display_name: profile!.display_name,
      photo_path: profile!.photo_path,
      niches: profile!.niches ?? [],
      bio: profile!.bio,
      skills: profile!.skills ?? [],
    }));
}

export type VideoChoice = { id: string; user_id: string; platform: string; title: string | null; url: string; position: number };

/** Each picked creator's profile videos, for the "Featured video" picker. */
export async function getVideoChoices(userIds: string[], db: Admin = createAdminClient()): Promise<Map<string, VideoChoice[]>> {
  const out = new Map<string, VideoChoice[]>();
  if (userIds.length === 0) return out;
  const { data } = await db.from("profile_videos").select("id, user_id, platform, title, url, position").in("user_id", userIds).order("position");
  for (const v of (data ?? []) as VideoChoice[]) out.set(v.user_id, [...(out.get(v.user_id) ?? []), v]);
  return out;
}

/**
 * A creator's audience from their profile, for an edition: Instagram first (what they typed),
 * else YouTube (verified by YouTube when the channel is linked). Null when they added none.
 */
export async function profileCount(userId: string, db: Admin = createAdminClient()) {
  const { data } = await db
    .from("platform_accounts")
    .select("platform, source, self_followers, account_stats(followers, followers_hidden)")
    .eq("user_id", userId);
  type Stats = { followers: number | null; followers_hidden: boolean } | null;
  type Row = { platform: SpotlightPlatform; source: string; self_followers: number | null; account_stats: Stats | Stats[] };
  const rows = (data ?? []) as unknown as Row[];
  for (const platform of ["instagram", "youtube"] as const) {
    const r = rows.find((x) => x.platform === platform);
    if (!r) continue;
    const stats = Array.isArray(r.account_stats) ? r.account_stats[0] : r.account_stats;
    const verified = r.source === "verified" && !!stats && !stats.followers_hidden && stats.followers !== null;
    const followers = Number(verified ? stats!.followers : (r.self_followers ?? 0)) || 0;
    if (followers > 0) return { platform, followers, verified };
  }
  return null;
}

export type EditionCandidate = {
  user_id: string;
  handle: string;
  display_name: string;
  photo_path: string | null;
  skills: string[];
  city_slug: string | null;
  videos: number;
  recent_days: number | null;
};

/**
 * Creators for a weekly edition: search by name or profile link, and/or by skill. Listed, public
 * members only, never the Peerpop account. Follower counts play no part here.
 */
export async function searchCreators(
  q: string,
  skill: string | null,
  now: number,
  db: Admin = createAdminClient(),
  /** The admin's Shortlist instead of a search. */
  only?: string[],
): Promise<EditionCandidate[]> {
  const term = q.replace(/[%_,()]/g, " ").trim().slice(0, 60);
  if (!term && !skill && !only?.length) return [];
  let query = db
    .from("creator_profiles")
    .select("user_id, handle, display_name, photo_path, skills, city_slug, is_listed, is_private, profile_videos(count)")
    .eq("is_listed", true)
    .limit(60);
  if (term) query = query.or(`display_name.ilike.%${term}%,handle.ilike.%${term.replace(/^@/, "").replace(/\s+/g, "")}%`);
  if (skill) query = query.contains("skills", [skill]);
  if (only?.length) query = query.in("user_id", only.slice(0, 60));
  const [{ data }, { data: officials }, { data: past }] = await Promise.all([
    query,
    db.from("official_accounts").select("user_id"),
    db.from("spotlight_awards").select("user_id, awarded_at").eq("status", "active").not("awarded_at", "is", null).limit(5000),
  ]);
  const skip = new Set((officials ?? []).map((o) => o.user_id as string));
  const awardedAt = new Map<string, string[]>();
  for (const a of past ?? []) awardedAt.set(a.user_id as string, [...(awardedAt.get(a.user_id as string) ?? []), a.awarded_at as string]);
  type Row = Omit<EditionCandidate, "videos" | "recent_days"> & { is_private: boolean | null; profile_videos: { count: number }[] | null };
  return ((data ?? []) as unknown as Row[])
    .filter((r) => !r.is_private && !skip.has(r.user_id))
    .map((r) => ({
      user_id: r.user_id,
      handle: r.handle,
      display_name: r.display_name,
      photo_path: r.photo_path,
      skills: r.skills ?? [],
      city_slug: r.city_slug,
      videos: r.profile_videos?.[0]?.count ?? 0,
      recent_days: recentSpotlightDays(awardedAt.get(r.user_id) ?? [], now),
    }))
    // Creators with work to show first.
    .sort((a, b) => Number(b.videos > 0) - Number(a.videos > 0));
}

/**
 * Creators who can be featured: listed, public, not the Peerpop account, with a count on the
 * chosen platform. YouTube counts come from YouTube itself when the channel is verified;
 * Instagram counts are what the creator typed, which the admin checks before publishing.
 */
export async function getCandidates(
  platform: SpotlightPlatform,
  filter: { niche: string | null; min: number | null; max: number | null; sort: "desc" | "asc" },
  now: number,
  db: Admin = createAdminClient(),
): Promise<Candidate[]> {
  const [{ data }, { data: officials }, { data: past }] = await Promise.all([
    db
      .from("platform_accounts")
      .select("user_id, handle, source, self_followers, account_stats(followers, followers_hidden), profile:creator_profiles!inner(handle, display_name, photo_path, niches, is_listed, is_private)")
      .eq("platform", platform)
      .limit(5000),
    db.from("official_accounts").select("user_id"),
    db.from("spotlight_awards").select("user_id, awarded_at").eq("status", "active").not("awarded_at", "is", null).limit(5000),
  ]);
  type Stats = { followers: number | null; followers_hidden: boolean } | null;
  type Row = {
    user_id: string;
    handle: string | null;
    source: string;
    self_followers: number | null;
    account_stats: Stats | Stats[];
    profile: { handle: string; display_name: string; photo_path: string | null; niches: string[] | null; is_listed: boolean; is_private: boolean | null } | null;
  };
  const skip = new Set((officials ?? []).map((o) => o.user_id as string));
  const awardedAt = new Map<string, string[]>();
  for (const a of past ?? []) awardedAt.set(a.user_id as string, [...(awardedAt.get(a.user_id as string) ?? []), a.awarded_at as string]);
  const out: Candidate[] = [];
  for (const r of (data ?? []) as unknown as Row[]) {
    const p = r.profile;
    if (!p || !p.is_listed || p.is_private || skip.has(r.user_id)) continue;
    const stats = Array.isArray(r.account_stats) ? r.account_stats[0] : r.account_stats;
    const verified = r.source === "verified" && !!stats && !stats.followers_hidden && stats.followers !== null;
    const followers = Number(verified ? stats!.followers : (r.self_followers ?? 0)) || 0;
    if (followers <= 0) continue;
    if (filter.niche && !(p.niches ?? []).includes(filter.niche)) continue;
    if (filter.min !== null && followers < filter.min) continue;
    if (filter.max !== null && followers > filter.max) continue;
    out.push({
      user_id: r.user_id,
      handle: p.handle,
      display_name: p.display_name,
      photo_path: p.photo_path,
      niches: p.niches ?? [],
      account_handle: r.handle,
      followers,
      verified,
      recent_days: recentSpotlightDays(awardedAt.get(r.user_id) ?? [], now),
    });
  }
  return out.sort((a, b) => (filter.sort === "asc" ? a.followers - b.followers : b.followers - a.followers)).slice(0, 200);
}

export type EventStats = {
  views: number;
  likes: number;
  comments: number;
  profileVisits: number;
  cardDownloads: number;
  emailClicks: number;
  newConnections: number;
  cameBack: number;
  featured: number;
  /** Weekly editions: visits to the Spotlight page, video plays and Connect taps there. */
  pageViews: number;
  videoPlays: number;
  connects: number;
};

/** The numbers on Admin → Peerpop Spotlight for one published event. */
export async function getEventStats(e: SpotlightEvent, awards: AdminAward[], db: Admin = createAdminClient()): Promise<EventStats> {
  const active = awards.filter((a) => a.status === "active");
  const ids = active.map((a) => a.user_id);
  const since = e.published_at ?? e.created_at;
  const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const kind = (k: string) => count(db.from("spotlight_activity").select("id", { count: "exact", head: true }).eq("event_id", e.id).eq("kind", k));
  const [pageViews, videoPlays, connects] = await Promise.all([kind("page_view"), kind("video_play"), kind("connect")]);
  const [views, profileVisits, cardDownloads, emailClicks, likes, comments, newConnections, back] = await Promise.all([
    count(db.from("spotlight_activity").select("id", { count: "exact", head: true }).eq("event_id", e.id).eq("kind", "view")),
    count(db.from("spotlight_activity").select("id", { count: "exact", head: true }).eq("event_id", e.id).eq("kind", "profile_click")),
    count(db.from("spotlight_activity").select("id", { count: "exact", head: true }).eq("event_id", e.id).eq("kind", "card_download")),
    count(db.from("spotlight_activity").select("id", { count: "exact", head: true }).eq("event_id", e.id).eq("kind", "email_click")),
    e.post_id ? count(db.from("post_likes").select("post_id", { count: "exact", head: true }).eq("post_id", e.post_id)) : 0,
    e.post_id ? count(db.from("post_comments").select("id", { count: "exact", head: true }).eq("post_id", e.post_id)) : 0,
    ids.length ? count(db.from("connections").select("id", { count: "exact", head: true }).in("to_user", ids).gte("created_at", since)) : 0,
    // "Came back": a featured creator opened the post, their card, or sent a chat after being featured.
    ids.length
      ? Promise.all([
          db.from("spotlight_activity").select("user_id").eq("event_id", e.id).in("user_id", ids),
          db.from("messages").select("sender_id").in("sender_id", ids).gte("created_at", since).limit(2000),
        ]).then(([a, m]) => new Set([...(a.data ?? []).map((r) => r.user_id as string), ...(m.data ?? []).map((r) => r.sender_id as string)]).size)
      : 0,
  ]);
  return { views, likes, comments, profileVisits, cardDownloads, emailClicks, newConnections, cameBack: back, featured: active.length, pageViews, videoPlays, connects };
}

export type PublishResult = { ok: true; emails: number; bells: number } | { ok: false; message: string };

/**
 * Publishes a Spotlight. Every step checks what's already done first, so pressing Publish
 * twice (or a timer retry) never makes a second post, badge, bell or email.
 */
export async function publishEvent(eventId: string, now: number, db: Admin = createAdminClient()): Promise<PublishResult> {
  if (!canPublishHere()) return { ok: false, message: "Publishing only works on www.peerpop.in, so nothing is sent from a preview." };
  const e = await getEvent(eventId, db);
  if (!e) return { ok: false, message: "That Spotlight wasn't found." };
  const awards = (await getAwards(eventId, db)).filter((a) => a.status === "active");
  if (awards.length === 0) return { ok: false, message: "Pick at least one creator first." };
  const official = await officialSender(db);
  if (!official.id) return { ok: false, message: "No official Peerpop account is set up." };

  const publishedAt = e.published_at ?? new Date(now).toISOString();
  const pinnedUntil = new Date(Date.parse(publishedAt) + PIN_DAYS * 86400000).toISOString();

  // 1. The feed post (one per Spotlight; the database refuses a second).
  let postId = e.post_id;
  if (!postId) {
    const { data: existing } = await db.from("posts").select("id").eq("spotlight_event_id", eventId).maybeSingle();
    postId = (existing?.id as string | undefined) ?? null;
  }
  if (!postId) {
    const { data, error } = await db
      .from("posts")
      .insert({ author_id: official.id, body: postBody(e), spotlight_event_id: eventId, pinned_until: pinnedUntil })
      .select("id")
      .single();
    if (error) {
      const { data: again } = await db.from("posts").select("id").eq("spotlight_event_id", eventId).maybeSingle();
      if (!again) {
        console.error("spotlight post", error.code);
        return { ok: false, message: "Couldn't create the feed post. Nothing was published. Please try again." };
      }
      postId = again.id as string;
    } else postId = data.id as string;
  }

  // 2. Published: the badges appear now.
  const { error: pubErr } = await db
    .from("spotlight_events")
    .update({ status: "published", published_at: publishedAt, post_id: postId, updated_at: new Date(now).toISOString() })
    .eq("id", eventId);
  if (pubErr) return { ok: false, message: "Couldn't publish. Please try again." };
  await db.from("spotlight_awards").update({ awarded_at: publishedAt }).eq("event_id", eventId).is("awarded_at", null);

  // 3. Bells (the database sends each one once).
  const { data: bells } = await db.rpc("spotlight_notify", { p_event: eventId });

  // 4. One email per featured creator, claimed first so a retry can't send it twice.
  let emails = 0;
  const url = (awardId: string) => `${SITE_URL}/spotlight/${eventId}?a=${awardId}`;
  for (const a of awards) {
    const { data: claimed } = await db.from("spotlight_awards").update({ email_status: "sending" }).eq("id", a.id).eq("email_status", "pending").select("id");
    if (!claimed?.length) continue;
    const to = await recipientFor(db, a.user_id, "network").catch(() => null);
    if (!to) {
      await db.from("spotlight_awards").update({ email_status: "skipped" }).eq("id", a.id);
      continue;
    }
    const mail = spotlightEmail({ name: firstName(a.display_name), category: e.category, url: url(a.id), unsubscribe: to.unsubscribe });
    const ok = await sendEmail({ to: to.to, ...mail }).catch(() => false);
    await db
      .from("spotlight_awards")
      .update(ok ? { email_status: "sent", email_sent_at: new Date().toISOString() } : { email_status: "failed" })
      .eq("id", a.id);
    if (ok) emails++;
  }
  return { ok: true, emails, bells: Number(bells ?? 0) };
}

/** Publishes every scheduled Spotlight whose time has come. Runs with the 11:30 AM and 7:30 PM timers. */
export async function publishDueSpotlights(now: number) {
  const db = createAdminClient();
  const { data, error } = await db.from("spotlight_events").select("id").eq("status", "scheduled").lte("publish_at", new Date(now).toISOString());
  if (error || !data) return 0;
  let done = 0;
  for (const row of data) {
    const r = await publishEvent(row.id as string, now, db);
    if (r.ok) done++;
    else console.error("scheduled spotlight", r.message);
  }
  return done;
}
