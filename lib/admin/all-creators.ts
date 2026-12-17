import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { profileGaps } from "./completeness";

type Db = ReturnType<typeof createAdminClient>;

export type AdminCreator = {
  id: string;
  handle: string;
  name: string;
  photo: string | null;
  bio: string;
  city: string | null;
  skills: string[];
  niches: string[];
  isPrivate: boolean;
  listed: boolean;
  joined: string;
  /** Biggest Instagram/YouTube audience (verified count when there is one, else self-reported). */
  followers: number | null;
  instagram: string | null;
  youtube: string | null;
  videos: number;
  gaps: string[];
  /** City + niche + an Instagram/YouTube page: what Home asks for before Post a collab. */
  basics: boolean;
};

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

type ProfileRow = {
  user_id: string;
  handle: string;
  display_name: string;
  photo_path: string | null;
  bio: string | null;
  city_slug: string | null;
  niches: string[];
  skills: string[];
  is_private: boolean;
  is_listed: boolean;
  created_at: string;
};
type ChannelRow = { id: string; user_id: string; platform: string; url: string | null; handle: string | null; source: string; self_followers: number | null };

/**
 * Every creator profile, including private, hidden and half-filled ones, for the admin.
 * Reads with the secret key, so only call it after checking the viewer is an admin.
 */
export async function getAllCreators(db: Db): Promise<AdminCreator[]> {
  const [profiles, channels, stats, videos, official] = await Promise.all([
    allRows<ProfileRow>((a, b) =>
      db.from("creator_profiles").select("user_id, handle, display_name, photo_path, bio, city_slug, niches, skills, is_private, is_listed, created_at").order("user_id").range(a, b),
    ),
    allRows<ChannelRow>((a, b) => db.from("platform_accounts").select("id, user_id, platform, url, handle, source, self_followers").order("id").range(a, b)),
    allRows<{ account_id: string; followers: number | null }>((a, b) => db.from("account_stats").select("account_id, followers").order("account_id").range(a, b)),
    allRows<{ user_id: string }>((a, b) => db.from("profile_videos").select("user_id").order("id").range(a, b)),
    db.from("official_accounts").select("user_id"),
  ]);
  const skip = new Set((official.data ?? []).map((o) => o.user_id as string));
  const statBy = new Map(stats.map((s) => [s.account_id, s.followers]));
  const chans = new Map<string, ChannelRow[]>();
  for (const c of channels) chans.set(c.user_id, [...(chans.get(c.user_id) ?? []), c]);
  const vids = new Map<string, number>();
  for (const v of videos) vids.set(v.user_id, (vids.get(v.user_id) ?? 0) + 1);

  return profiles
    .filter((p) => !skip.has(p.user_id))
    .map((p) => {
      const mine = chans.get(p.user_id) ?? [];
      const counts = mine.map((c) => (c.source === "verified" ? (statBy.get(c.id) ?? c.self_followers) : c.self_followers)).filter((n): n is number => n != null);
      const link = (platform: string) => {
        const c = mine.find((x) => x.platform === platform);
        return c ? (c.url ?? c.handle) : null;
      };
      const gaps = profileGaps({
        hasProfile: true,
        photo: !!p.photo_path,
        city: !!p.city_slug,
        bio: !!p.bio?.trim(),
        skills: p.skills.length,
        niches: p.niches.length,
        channels: mine.length,
        videos: vids.get(p.user_id) ?? 0,
      });
      return {
        id: p.user_id,
        handle: p.handle,
        name: p.display_name,
        photo: p.photo_path,
        bio: p.bio?.trim() ?? "",
        city: p.city_slug,
        skills: p.skills,
        niches: p.niches,
        isPrivate: p.is_private,
        listed: p.is_listed,
        joined: p.created_at,
        followers: counts.length ? Math.max(...counts) : null,
        instagram: link("instagram"),
        youtube: link("youtube"),
        videos: vids.get(p.user_id) ?? 0,
        gaps,
        basics: !!p.city_slug && p.niches.length > 0 && mine.some((c) => c.platform === "instagram" || c.platform === "youtube"),
      };
    });
}

export type CreatorFilters = { q: string; skill: string; niche: string; city: string; profile: string; list: string; sort: string };

/** Pure, so it can be tested: applies the admin page's filters and order. */
export function filterCreators(rows: AdminCreator[], f: CreatorFilters, shortlisted: Set<string>) {
  const q = f.q.toLowerCase();
  const shown = rows.filter(
    (r) =>
      (!q || [r.name, r.handle, r.bio].some((v) => v.toLowerCase().includes(q))) &&
      (!f.skill || r.skills.includes(f.skill)) &&
      (!f.niche || r.niches.includes(f.niche)) &&
      (!f.city || r.city === f.city) &&
      (f.profile !== "complete" || r.gaps.length === 0) &&
      (f.profile !== "basics" || r.basics) &&
      (f.profile !== "incomplete" || !r.basics) &&
      (f.profile !== "private" || r.isPrivate || !r.listed) &&
      (f.list !== "shortlist" || shortlisted.has(r.id)),
  );
  return shown.sort((a, b) => (f.sort === "new" ? b.joined.localeCompare(a.joined) : (b.followers ?? -1) - (a.followers ?? -1) || b.joined.localeCompare(a.joined)));
}
