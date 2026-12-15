import type { createClient } from "@/lib/supabase/server";
import { CITIES, NICHES, SKILLS, labelFor } from "@/lib/catalog";
import { INDUSTRIES } from "@/lib/org/catalog";
import { avatarUrl } from "@/lib/profile/avatar";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** One person (or brand) who opened my profile in the last 30 days. Brands and agencies come without a name. */
export type ProfileVisitor = {
  viewer_type: "creator" | "brand" | "agency";
  user_id: string | null;
  handle: string | null;
  display_name: string | null;
  photo_path: string | null;
  city_slug: string | null;
  skills: string[];
  niches: string[];
  industry: string | null;
  viewed_at: string;
  /** On how many days they opened it. */
  times: number;
};

export type VisitSummary = {
  /** People who viewed me in the last 30 days. */
  total: number;
  /** Of those, how many came after I last opened "Who viewed your profile". */
  fresh: number;
  /** Instagram/YouTube, category and city are done, so names are shown. */
  unlocked: boolean;
  /** I browse privately (names hidden from me too). */
  private: boolean;
};

/**
 * Members see nothing yet: visits are only recorded (from 15 Dec 2026) so we can check after a week
 * whether real views reach complete AND blank profiles. Turning this on shows the Home line, the daily
 * bell, the profile button, the menu link and the /profile-views page (admins can open the page already).
 */
export const PROFILE_VIEWS_VISIBLE = false;

export const NO_VIEWS: VisitSummary = { total: 0, fresh: 0, unlocked: false, private: false };

const NONE: VisitSummary = { total: 0, fresh: 0, unlocked: false, private: false };

/** Saves that the signed-in member opened this creator's profile. The database skips self, blocked, private and the Peerpop account. */
export async function logProfileVisit(supabase: Supabase, target: string) {
  await supabase.rpc("log_profile_visit", { target });
}

/** Counts for Home and the views page. All zero until SQL 31 is run. */
export async function getVisitSummary(supabase: Supabase): Promise<VisitSummary> {
  const { data } = await supabase.rpc("my_profile_visit_summary");
  const row = Array.isArray(data) ? data[0] : data;
  return row ? { ...NONE, ...(row as VisitSummary) } : NONE;
}

/** Who viewed me, newest first. Empty until my basics are done (the database checks). */
export async function getProfileVisitors(supabase: Supabase) {
  const { data } = await supabase.rpc("my_profile_visitors");
  return (data ?? []) as ProfileVisitor[];
}

export async function markVisitsSeen(supabase: Supabase) {
  await supabase.rpc("mark_profile_visits_seen");
}

/** At most one "New people viewed your profile" bell a day, only when there are new viewers. */
export async function ringVisitBell(supabase: Supabase) {
  await supabase.rpc("profile_visit_bell");
}

/** "A fashion brand from Mumbai" / "An agency from Pune". */
export function orgVisitorLabel(v: Pick<ProfileVisitor, "viewer_type" | "industry" | "city_slug">) {
  const what = v.viewer_type === "agency" ? "agency" : "brand";
  const industry = v.industry && v.industry !== "other" && v.viewer_type === "brand" ? labelFor(INDUSTRIES, v.industry).split(" & ")[0].toLowerCase() : null;
  const head = industry ? `${/^[aeiou]/.test(industry) ? "An" : "A"} ${industry} ${what}` : what === "agency" ? "An agency" : "A brand";
  return v.city_slug ? `${head} from ${labelFor(CITIES, v.city_slug)}` : head;
}

/** "Comedy · Mumbai" under a creator's name. */
export function creatorVisitorLine(v: Pick<ProfileVisitor, "skills" | "niches" | "city_slug">) {
  const what = v.niches[0] ? labelFor(NICHES, v.niches[0]) : v.skills[0] ? labelFor(SKILLS, v.skills[0]) : null;
  return [what, v.city_slug && labelFor(CITIES, v.city_slug)].filter(Boolean).join(" · ");
}

/** A viewer shown blurred to a creator whose profile isn't complete: only a tiny blurred picture leaves the server. */
export type BlurredVisitor = {
  viewer_type: "creator" | "brand" | "agency";
  /** A ~10px blurred copy of their photo as a data: URL, or null (no photo, or a brand). */
  blur: string | null;
  /** Length of their name, so the blurred bar looks the right size. The name itself is never sent. */
  name_length: number;
  viewed_at: string;
};

/**
 * Up to 5 latest viewers, for the blurred list. Read with the secret key (the database function can't be
 * called from a browser), and each photo is shrunk and blurred here, so nobody can un-blur it from the page.
 */
export async function getBlurredVisitors(userId: string): Promise<BlurredVisitor[]> {
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const { data } = await createAdminClient().rpc("profile_visit_teasers", { target: userId });
  const rows = (data ?? []) as { viewer_type: BlurredVisitor["viewer_type"]; photo_path: string | null; name_length: number | null; viewed_at: string }[];
  return Promise.all(
    rows.map(async (r) => ({
      viewer_type: r.viewer_type,
      blur: r.viewer_type === "creator" && r.photo_path ? await blurredPhoto(r.photo_path).catch(() => null) : null,
      name_length: r.name_length ?? 12,
      viewed_at: r.viewed_at,
    })),
  );
}

async function blurredPhoto(path: string) {
  const url = avatarUrl(path);
  if (!url) return null;
  const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
  if (!res.ok) return null;
  const { default: sharp } = await import("sharp");
  const tiny = await sharp(Buffer.from(await res.arrayBuffer())).resize(10, 10, { fit: "cover" }).blur(1).jpeg({ quality: 40 }).toBuffer();
  return `data:image/jpeg;base64,${tiny.toString("base64")}`;
}
