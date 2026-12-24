import "server-only";
import type { PayType } from "@/lib/pay/pay";
import type { Language, Niche, Skill } from "@/lib/catalog";
import type { CollabType, PartnerGender, PartnerSize, Platform, Timing } from "./structure";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

export const COLLAB_PAGE = 20;

type Person = { user_id: string; handle: string; display_name: string; photo_path: string | null };

export type Collab = {
  id: string;
  author_id: string;
  title: string;
  description: string;
  city_slug: string | null;
  niches: Niche[];
  roles_needed: Skill[];
  languages: Language[];
  shoot_date: string | null;
  /** Empty on collabs posted before the tick-box form (5 Dec 2026). */
  collab_type: CollabType | null;
  platform: Platform | null;
  partner_size: PartnerSize | null;
  timing: Timing | null;
  partner_gender: PartnerGender | null;
  /** Compensation, after SQL 41. Optional on projects; old ones show "Compensation not specified". */
  pay_type?: PayType | null;
  pay_amount?: string | null;
  status: "open" | "closed";
  created_at: string;
  closes_at: string;
  author: Person | null;
};

export type Interest = {
  id: string;
  post_id: string;
  user_id: string;
  message: string | null;
  status: "pending" | "accepted" | "declined";
  created_at: string;
  person?: Person | null;
};

const BASE_COLUMNS =
  "id, author_id, title, description, city_slug, niches, roles_needed, languages, shoot_date, collab_type, platform, partner_size, timing, partner_gender, status, created_at, closes_at, author:creator_profiles!collab_posts_author_id_fkey(user_id, handle, display_name, photo_path)";
// Pay columns come with SQL 41; until it runs, reads fall back to the base columns.
const COLUMNS = `${BASE_COLUMNS}, pay_type, pay_amount`;

export function isOpen(c: Pick<Collab, "status" | "closes_at">, now: number) {
  return c.status === "open" && Date.parse(c.closes_at) > now;
}

export type CollabFilters = { city: string | null; niche: Niche | null; role: Skill | null; type?: CollabType | null };

/** Open collabs, newest first. Posts by hidden or blocked authors are left out. */
export async function listCollabs(supabase: Client, f: CollabFilters, page: number, nowIso: string, size = COLLAB_PAGE) {
  const first = await listCollabsWith(supabase, COLUMNS, f, page, nowIso, size);
  return first.error ? listCollabsWith(supabase, BASE_COLUMNS, f, page, nowIso, size) : first;
}

async function listCollabsWith(supabase: Client, cols: string, f: CollabFilters, page: number, nowIso: string, size: number) {
  let q = supabase
    .from("collab_posts")
    .select(cols, { count: "exact" })
    .eq("status", "open")
    .gt("closes_at", nowIso)
    .order("created_at", { ascending: false })
    .range(page * size, page * size + size - 1);
  if (f.city) q = q.eq("city_slug", f.city);
  if (f.niche) q = q.contains("niches", [f.niche]);
  if (f.role) q = q.contains("roles_needed", [f.role]);
  if (f.type) q = q.eq("collab_type", f.type);
  const { data, count, error } = await q;
  return { collabs: ((data ?? []) as unknown as Collab[]).filter((c) => c.author), total: count ?? 0, error };
}

export async function getCollab(supabase: Client, id: string) {
  const first = await supabase.from("collab_posts").select(COLUMNS).eq("id", id).maybeSingle();
  const { data } = first.error ? await supabase.from("collab_posts").select(BASE_COLUMNS).eq("id", id).maybeSingle() : first;
  const collab = data as unknown as Collab | null;
  return collab?.author ? collab : null;
}

/** Open collabs by one creator, for their profile. */
export async function getOpenCollabsBy(supabase: Client, authorId: string, nowIso: string) {
  const { data } = await supabase
    .from("collab_posts")
    .select("id, title, roles_needed, city_slug, shoot_date")
    .eq("author_id", authorId)
    .eq("status", "open")
    .gt("closes_at", nowIso)
    .order("created_at", { ascending: false })
    .limit(10);
  return (data ?? []) as Pick<Collab, "id" | "title" | "roles_needed" | "city_slug" | "shoot_date">[];
}

/** Everyone who's interested, for the post's author (the database shows them only to the author). */
export async function getInterests(supabase: Client, postId: string) {
  const { data } = await supabase
    .from("collab_interests")
    .select(
      "id, post_id, user_id, message, status, created_at, person:creator_profiles!collab_interests_user_id_fkey(user_id, handle, display_name, photo_path)",
    )
    .eq("post_id", postId)
    .order("created_at");
  return ((data ?? []) as unknown as Interest[]).filter((i) => i.person);
}

export async function getMyInterest(supabase: Client, postId: string, me: string) {
  const { data } = await supabase
    .from("collab_interests")
    .select("id, post_id, user_id, message, status, created_at")
    .eq("post_id", postId)
    .eq("user_id", me)
    .maybeSingle();
  return data as Interest | null;
}

/** My collab posts (any status) with how many people are waiting on each. */
export async function getMyCollabs(supabase: Client, me: string) {
  const read = (cols: string) =>
    supabase.from("collab_posts").select(`${cols}, collab_interests(status)`).eq("author_id", me).order("created_at", { ascending: false }).limit(50);
  const first = await read(COLUMNS);
  const { data } = first.error ? await read(BASE_COLUMNS) : first;
  return ((data ?? []) as unknown as (Collab & {
    collab_interests: { status: string }[];
  })[]).map(({ collab_interests, ...c }) => ({
    ...c,
    waiting: collab_interests.filter((i) => i.status === "pending").length,
  }));
}

/** "I'm in" requests still waiting for my answer, on my open collabs (the header's Collabs badge). */
export async function countWaitingInterests(supabase: Client, me: string) {
  const { count } = await supabase
    .from("collab_interests")
    .select("id, post:collab_posts!inner(author_id, status)", { count: "exact", head: true })
    .eq("status", "pending")
    .eq("post.author_id", me)
    .eq("post.status", "open");
  return count ?? 0;
}

export type WaitingInterest = {
  id: string;
  post_id: string;
  message: string | null;
  created_at: string;
  title: string;
  person: Person;
};

/** The newest "I'm in" requests waiting for my answer, for the box at the top of Home. */
export async function getWaitingInterests(supabase: Client, me: string, limit = 3) {
  const { data, count } = await supabase
    .from("collab_interests")
    .select(
      "id, post_id, message, created_at, post:collab_posts!inner(author_id, status, title), person:creator_profiles!collab_interests_user_id_fkey(user_id, handle, display_name, photo_path)",
      { count: "exact" },
    )
    .eq("status", "pending")
    .eq("post.author_id", me)
    .eq("post.status", "open")
    .order("created_at", { ascending: false })
    .limit(limit);
  type Row = Omit<WaitingInterest, "title" | "person"> & { post: { title: string }; person: Person | null };
  const interests = ((data ?? []) as unknown as Row[]).flatMap(({ post, person, ...r }) =>
    person ? [{ ...r, title: post.title, person }] : [],
  );
  return { total: Math.max(count ?? 0, interests.length), interests };
}

export type MyInterest = {
  id: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
  responded_at: string | null;
  post: { id: string; title: string; city_slug: string | null; status: "open" | "closed"; closes_at: string; author: { handle: string; display_name: string } | null };
};

/** Collabs I said "I'm in" to, newest first, with the answer so far (the "My I'm in" tab). */
export async function getMyInterests(supabase: Client, me: string) {
  const { data } = await supabase
    .from("collab_interests")
    .select(
      "id, status, created_at, responded_at, post:collab_posts!inner(id, title, city_slug, status, closes_at, author:creator_profiles!collab_posts_author_id_fkey(handle, display_name))",
    )
    .eq("user_id", me)
    .order("created_at", { ascending: false })
    .limit(100);
  return ((data ?? []) as unknown as MyInterest[]).filter((i) => i.post?.author);
}
