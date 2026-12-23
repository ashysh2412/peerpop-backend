import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { AccountStats, Contacts, OwnYouTube, PlatformAccount, Profile, ProfileVideo } from "./types";
import { getSessionUser } from "@/lib/supabase/session";

const BASE_PROFILE_COLUMNS =
  "user_id, handle, display_name, photo_path, bio, city_slug, niches, skills, languages, open_to_collab, is_listed, is_private";
// availability comes with SQL 41; until it runs, profiles are read without it.
const PROFILE_COLUMNS = `${BASE_PROFILE_COLUMNS}, availability`;

/** The signed-in user, or a redirect to sign in. */
export async function requireUser(next = "/home") {
  const supabase = await createClient();
  const {
    data: { user },
  } = await getSessionUser(supabase);
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { supabase, user };
}

type Client = Awaited<ReturnType<typeof createClient>>;

export async function getProfileById(supabase: Client, userId: string) {
  const read = (cols: string) => supabase.from("creator_profiles").select(cols).eq("user_id", userId).maybeSingle();
  const first = await read(PROFILE_COLUMNS);
  const { data } = first.error ? await read(BASE_PROFILE_COLUMNS) : first;
  return data as unknown as Profile | null;
}

export async function getProfileByHandle(supabase: Client, handle: string) {
  const read = (cols: string) => supabase.from("creator_profiles").select(cols).eq("handle", handle.toLowerCase()).maybeSingle();
  const first = await read(PROFILE_COLUMNS);
  const { data } = first.error ? await read(BASE_PROFILE_COLUMNS) : first;
  return data as unknown as Profile | null;
}

const PLATFORM_COLUMNS = "id, user_id, platform, handle, url, source, self_followers, self_avg_views, self_updated_at, checked_at";
const STATS_COLUMNS =
  "account_id, followers, followers_hidden, avg_views_last10, uploads_per_week, growth_30d_abs, growth_30d_pct, computed_at";

/** Attaches computed stats to verified accounts. */
async function withStats<T extends PlatformAccount>(supabase: Client, accounts: T[]): Promise<T[]> {
  const ids = accounts.filter((a) => a.source === "verified").map((a) => a.id);
  if (ids.length === 0) return accounts;
  const { data } = await supabase.from("account_stats").select(STATS_COLUMNS).in("account_id", ids);
  const byId = new Map((data ?? []).map(({ account_id, ...stats }) => [account_id as string, stats as AccountStats]));
  return accounts.map((a) => ({ ...a, stats: byId.get(a.id) ?? null }));
}

export async function getOwnPlatforms(supabase: Client, userId: string) {
  const { data } = await supabase
    .from("platform_accounts")
    .select(`${PLATFORM_COLUMNS}, verification_code, auto_share`)
    .eq("user_id", userId);
  return withStats(supabase, (data ?? []) as OwnYouTube[]);
}

export async function getPublicPlatforms(supabase: Client, userId: string) {
  const { data } = await supabase.from("public_platform_accounts").select(PLATFORM_COLUMNS).eq("user_id", userId);
  return withStats(supabase, (data ?? []) as PlatformAccount[]);
}

/** Admin only (secret-key client): every channel, also of private and hidden profiles. */
export async function getAllPlatforms(db: Client, userId: string) {
  const { data } = await db.from("platform_accounts").select(PLATFORM_COLUMNS).eq("user_id", userId);
  return withStats(db, (data ?? []) as PlatformAccount[]);
}

export async function getVideos(supabase: Client, userId: string) {
  const { data } = await supabase
    .from("profile_videos")
    .select("id, platform, url, external_id, title, thumbnail_url, position")
    .eq("user_id", userId)
    .order("position");
  return (data ?? []) as ProfileVideo[];
}

export async function getOwnContacts(supabase: Client, userId: string) {
  const { data } = await supabase
    .from("creator_contacts")
    .select("contact_email, contact_whatsapp, contact_note")
    .eq("user_id", userId)
    .maybeSingle();
  return (data ?? { contact_email: null, contact_whatsapp: null, contact_note: null }) as Contacts;
}
