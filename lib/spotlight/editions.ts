import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { CITIES, SKILLS, labelFor } from "@/lib/catalog";
import type { ProfileVideo } from "@/lib/profile/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { supabaseEnv } from "@/lib/supabase/env";
import { cityGroups, isCityEdition, type CityGroup } from "./cities";
import { getSpotlightBlocks, type SpotlightBlock, type SpotlightCreator } from "./data";
import { editionIntro } from "./rules";

/** Cache tag of the public Spotlight pages; publishing or editing an edition expires it. */
export const SPOTLIGHT_TAG = "spotlight-editions";

export type EditionCreator = SpotlightCreator & {
  craft: string;
  city: string | null;
  blurb: string;
  video: ProfileVideo | null;
};

export type Edition = Omit<SpotlightBlock, "creators"> & {
  creators: EditionCreator[];
  /** "Top creator cities" editions: creators grouped by city with each city's creator count. */
  cities?: CityGroup<EditionCreator>[];
};

export type EditionSummary = {
  id: string;
  edition: number;
  title: string;
  category: string;
  tagline: string;
  published_at: string | null;
  photos: { name: string; photo_path: string | null }[];
};

type Db = ReturnType<typeof createAdminClient>;

/** The server key when there is one (live site); else read as a signed-out visitor (published only). */
function publicDb(): Db {
  return process.env.SUPABASE_SECRET_KEY
    ? createAdminClient()
    : (createClient(supabaseEnv().url, supabaseEnv().key, { auth: { persistSession: false } }) as unknown as Db);
}

/** Adds each creator's craft, city, intro and chosen video to a Spotlight. */
async function dress(db: Db, block: SpotlightBlock): Promise<Edition> {
  const ids = block.creators.map((c) => c.user_id);
  const [{ data: profiles }, { data: videos }] = await Promise.all([
    ids.length ? db.from("creator_profiles").select("user_id, bio, skills, city_slug").in("user_id", ids) : { data: [] },
    ids.length
      ? db.from("profile_videos").select("id, user_id, platform, url, external_id, title, thumbnail_url, position").in("user_id", ids).order("position")
      : { data: [] },
  ]);
  type P = { user_id: string; bio: string | null; skills: string[] | null; city_slug: string | null };
  type V = ProfileVideo & { user_id: string };
  const byUser = new Map(((profiles ?? []) as P[]).map((p) => [p.user_id, p]));
  const vids = (videos ?? []) as V[];
  return {
    ...block,
    creators: block.creators.map((c) => {
      const p = byUser.get(c.user_id);
      // The admin's pick, else their first pinned video, else none.
      const video = vids.find((v) => v.id === c.video_id && v.user_id === c.user_id) ?? vids.find((v) => v.user_id === c.user_id) ?? null;
      const skills = (p?.skills ?? []).slice(0, 2).map((s) => labelFor(SKILLS, s));
      return {
        ...c,
        craft: c.specialisation?.trim() || skills.join(" · ") || "Creator",
        city: p?.city_slug ? labelFor(CITIES, p.city_slug) : null,
        blurb: editionIntro(c.intro, p?.bio),
        video: video ? { id: video.id, platform: video.platform, url: video.url, external_id: video.external_id, title: video.title, thumbnail_url: video.thumbnail_url, position: video.position } : null,
      };
    }),
  };
}

/** One edition by id with the admin client (drafts too), for the admin preview. */
export async function getEditionForAdmin(id: string): Promise<Edition | null> {
  const db = createAdminClient();
  const block = (await getSpotlightBlocks(db as never, [id])).get(id);
  return block ? dress(db, block) : null;
}

async function publishedEditions(db: Db) {
  const { data, error } = await db
    .from("spotlight_events")
    .select("id, edition, kind, title, category, tagline, published_at")
    .eq("status", "published")
    .not("edition", "is", null)
    .order("edition", { ascending: false })
    .limit(200);
  if (error) return []; // SQL 34 not run yet
  return (data ?? []) as (Omit<EditionSummary, "photos"> & { kind: string })[];
}

/**
 * A published edition (by number, or the latest), plus the list of all published editions
 * for the archive. Cached for everyone; publishing expires it.
 */
export async function getPublishedEdition(number: number | null): Promise<{ edition: Edition | null; archive: EditionSummary[] }> {
  "use cache";
  cacheTag(SPOTLIGHT_TAG);
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  try {
    const db = publicDb();
    const list = await publishedEditions(db);
    // "This week" is the newest weekly edition; Edition 001 (the 10 Dec Spotlight) lives in the archive.
    const pick = number === null ? list.find((e) => e.kind === "edition") : list.find((e) => e.edition === number);
    const blocks = await getSpotlightBlocks(db as never, list.map((e) => e.id));
    const archive = list.map((e) => ({
      id: e.id,
      edition: e.edition,
      title: e.title,
      category: e.category,
      tagline: e.tagline,
      published_at: e.published_at,
      photos: (blocks.get(e.id)?.creators ?? []).map((c) => ({ name: c.display_name, photo_path: c.photo_path })),
    }));
    const block = pick ? blocks.get(pick.id) : undefined;
    const edition = block ? await dress(db, block) : null;
    if (edition && isCityEdition(edition.category)) edition.cities = await cityGroups(edition.creators, db).catch(() => undefined);
    return { edition, archive };
  } catch {
    // The Spotlight page and the homepage must never break because of this.
    return { edition: null, archive: [] };
  }
}
