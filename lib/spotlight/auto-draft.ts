import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { EDITION_BELL_FEATURED, NO_THEME, RECENT_DAYS, editionBellEveryone, type SpotlightPlatform } from "./rules";
import { nextEdition } from "./admin";
import { SUGGEST_COUNT, isWednesdayIST, pickSuggestions, type SuggestPool } from "./suggest";

type Admin = ReturnType<typeof createAdminClient>;
const DAY = 86400000;

/** Supabase returns at most 1,000 rows per call, so read in pages. */
async function allRows<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = [];
  for (let from = 0; from < 200_000; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error || !data) break;
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
}

/** Everyone who could be suggested: listed, public, with a photo and a follower count, never the Peerpop account. */
async function suggestionPool(now: number, db: Admin): Promise<SuggestPool[]> {
  const [profiles, accounts, { data: officials }, { data: past }, shortlistRes] = await Promise.all([
    allRows((a, b) =>
      db.from("creator_profiles").select("user_id, skills, niches, city_slug, is_private").eq("is_listed", true).not("photo_path", "is", null).order("user_id").range(a, b),
    ),
    allRows((a, b) =>
      db.from("platform_accounts").select("user_id, platform, source, self_followers, checked_at, account_stats(followers, followers_hidden)").in("platform", ["instagram", "youtube"]).order("id").range(a, b),
    ),
    db.from("official_accounts").select("user_id"),
    db.from("spotlight_awards").select("user_id, awarded_at").eq("status", "active").not("awarded_at", "is", null).limit(5000),
    db.from("admin_shortlist").select("user_id"),
  ]);
  const skip = new Set((officials ?? []).map((o) => o.user_id as string));
  const shortlist = new Set((shortlistRes.data ?? []).map((r) => r.user_id as string));
  const featured = new Map<string, number>();
  for (const a of past ?? []) {
    const t = Date.parse(a.awarded_at as string);
    featured.set(a.user_id as string, Math.max(featured.get(a.user_id as string) ?? 0, t));
  }
  type Stats = { followers: number | null; followers_hidden: boolean } | null;
  type Acc = { user_id: string; platform: SpotlightPlatform; source: string; self_followers: number | null; checked_at: string | null; account_stats: Stats | Stats[] };
  // Each creator's best count: a verified one beats a bigger typed one.
  const best = new Map<string, { platform: SpotlightPlatform; followers: number; verified: boolean }>();
  for (const r of accounts as unknown as Acc[]) {
    const stats = Array.isArray(r.account_stats) ? r.account_stats[0] : r.account_stats;
    const ytVerified = r.source === "verified" && !!stats && !stats.followers_hidden && stats.followers !== null;
    const followers = Number(ytVerified ? stats!.followers : (r.self_followers ?? 0)) || 0;
    if (followers <= 0) continue;
    const verified = ytVerified || !!r.checked_at;
    const cur = best.get(r.user_id);
    if (!cur || (verified && !cur.verified) || (verified === cur.verified && followers > cur.followers)) best.set(r.user_id, { platform: r.platform, followers, verified });
  }
  type Prof = { user_id: string; skills: string[] | null; niches: string[] | null; city_slug: string | null; is_private: boolean | null };
  const out: SuggestPool[] = [];
  for (const p of profiles as unknown as Prof[]) {
    const count = best.get(p.user_id);
    if (!count || p.is_private || skip.has(p.user_id)) continue;
    const last = featured.get(p.user_id);
    out.push({
      user_id: p.user_id,
      kind: p.skills?.[0] ?? p.niches?.[0] ?? null,
      city: p.city_slug,
      ...count,
      shortlisted: shortlist.has(p.user_id),
      featuredBefore: last !== undefined,
      featuredRecently: last !== undefined && now - last < RECENT_DAYS * DAY,
    });
  }
  return out;
}

/** Adds suggested creators to a draft edition until it has `count`, the same way Admin's "Add" does. */
async function fillDraft(eventId: string, count: number, now: number, db: Admin) {
  const { data: have } = await db.from("spotlight_awards").select("user_id").eq("event_id", eventId);
  const taken = new Set((have ?? []).map((r) => r.user_id as string));
  const need = count - taken.size;
  if (need <= 0) return 0;
  const picks = pickSuggestions((await suggestionPool(now, db)).filter((c) => !taken.has(c.user_id)), need);
  let added = 0;
  for (const c of picks) {
    const { data: firstVideo } = await db.from("profile_videos").select("id").eq("user_id", c.user_id).order("position").limit(1).maybeSingle();
    const { error } = await db.from("spotlight_awards").insert({
      event_id: eventId,
      user_id: c.user_id,
      platform: c.platform,
      follower_count: c.followers,
      count_source: c.verified ? "verified" : "admin_checked",
      specialisation: null,
      video_id: (firstVideo?.id as string | undefined) ?? null,
    });
    if (!error) added++;
  }
  return added;
}

export type DraftResult = { status: "created" | "filled" | "exists" | "not_wednesday" | "none_found"; id?: string; added?: number };

/**
 * The weekly Spotlight draft: a new edition with 4 suggested creators, ready for the admin to check
 * and Publish on Thursday. Runs with the Wednesday 11:30 AM timer (and from Admin's button with force).
 * If an unpublished edition already exists, it's used instead of making a second one, and only
 * topped up when it has nobody in it. Nothing is sent: drafts are invisible to members.
 */
export async function prepareWeeklyDraft(now: number, opts: { force?: boolean } = {}, db: Admin = createAdminClient()): Promise<DraftResult> {
  if (!opts.force && !isWednesdayIST(now)) return { status: "not_wednesday" };
  const { data: open, error } = await db
    .from("spotlight_events")
    .select("id")
    .eq("kind", "edition")
    .in("status", ["draft", "scheduled"])
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) return { status: "none_found" };
  if (open?.length) {
    const id = open[0].id as string;
    const { count } = await db.from("spotlight_awards").select("id", { count: "exact", head: true }).eq("event_id", id);
    if ((count ?? 0) > 0) return { status: "exists", id };
    const added = await fillDraft(id, SUGGEST_COUNT, now, db);
    return { status: added ? "filled" : "none_found", id, added };
  }
  const { data: made, error: insErr } = await db
    .from("spotlight_events")
    .insert({
      kind: "edition",
      edition: await nextEdition(db),
      title: "Peerpop Spotlight",
      category: NO_THEME,
      tagline: "",
      description: "",
      platform: null,
      target_count: SUGGEST_COUNT,
      bell_featured: EDITION_BELL_FEATURED,
      bell_everyone: editionBellEveryone(SUGGEST_COUNT),
    })
    .select("id")
    .single();
  if (insErr || !made) return { status: "none_found" };
  const added = await fillDraft(made.id as string, SUGGEST_COUNT, now, db);
  return { status: "created", id: made.id as string, added };
}
