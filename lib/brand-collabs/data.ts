import "server-only";
import { getBrandFaces } from "@/lib/org/data";
import type { PayType } from "@/lib/pay/pay";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

export type BrandCollab = {
  id: string;
  requirement: string;
  city_slug: string | null;
  niche: string | null;
  followers: string;
  status: "open" | "closed";
  closes_at: string;
  created_at: string;
  /** Compensation, after SQL 41. Null on older brand deals: shown as "Compensation not specified". */
  pay_type?: PayType | null;
  pay_amount?: string | null;
};

/** An open brand collab as creators see it, with the brand's public name and links. */
export type OpenBrandCollab = Omit<BrandCollab, "status"> & {
  org_id: string;
  org_name: string;
  org_type: "brand" | "agency";
  industry: string;
  website_url: string | null;
  instagram_handle: string | null;
  interested: number;
  i_am_in: boolean;
  /** The brand's web name (/b/<handle>) and logo, after SQL 36. */
  org_handle?: string | null;
  org_logo?: string | null;
};

export type Applicant = {
  creator_id: string;
  handle: string;
  display_name: string;
  photo_path: string | null;
  city_slug: string | null;
  niches: string[];
  is_listed: boolean;
  max_followers: number | null;
  created_at: string;
};

export type BrandChat = {
  org_id: string;
  creator_id: string;
  org_name: string;
  org_type: "brand" | "agency";
  creator_handle: string;
  creator_name: string;
  creator_photo: string | null;
  last_body: string;
  last_at: string;
  last_from_me: boolean;
  unread: number;
};

export type BrandMessage = { id: string; sender_id: string; body: string; created_at: string };

const BASE_COLUMNS = "id, requirement, city_slug, niche, followers, status, closes_at, created_at";
// Pay columns come with SQL 41; until it runs, reads fall back to the base columns.
const COLUMNS = `${BASE_COLUMNS}, pay_type, pay_amount`;
export const BRAND_MESSAGE_COLUMNS = "id, sender_id, body, created_at";

/** Open brand collabs for creators (empty until SQL 33 is run). */
export async function getOpenBrandCollabs(supabase: Client): Promise<OpenBrandCollab[]> {
  const { data, error } = await supabase.rpc("open_brand_collabs");
  if (error) return [];
  const rows = (data ?? []) as OpenBrandCollab[];
  const faces = await getBrandFaces(supabase, rows.map((c) => c.org_id));
  return rows.map((c) => ({
    ...c,
    interested: Number(c.interested),
    org_handle: faces.get(c.org_id)?.handle ?? null,
    org_logo: faces.get(c.org_id)?.logo_path ?? null,
  }));
}

/** The signed-in brand's own collabs, newest first, with how many creators said "I'm in". */
export async function getOwnBrandCollabs(supabase: Client, orgId: string) {
  const read = (cols: string) =>
    supabase.from("brand_collabs").select(`${cols}, brand_collab_interests(count)`).eq("org_id", orgId).order("created_at", { ascending: false }).limit(100);
  let { data, error } = await read(COLUMNS);
  if (error) ({ data, error } = await read(BASE_COLUMNS));
  if (error) return [];
  return (data ?? []).map((row) => {
    const { brand_collab_interests: n, ...c } = row as unknown as BrandCollab & { brand_collab_interests: { count: number }[] };
    return { ...c, interested: n?.[0]?.count ?? 0 };
  });
}

/** One of the signed-in brand's collabs (RLS returns nothing for anyone else's). */
export async function getOwnBrandCollab(supabase: Client, id: string) {
  const first = await supabase.from("brand_collabs").select(COLUMNS).eq("id", id).maybeSingle();
  const { data } = first.error ? await supabase.from("brand_collabs").select(BASE_COLUMNS).eq("id", id).maybeSingle() : first;
  return (data as BrandCollab | null) ?? null;
}

export async function getApplicants(supabase: Client, collabId: string): Promise<Applicant[]> {
  const { data, error } = await supabase.rpc("brand_collab_applicants", { p_collab: collabId });
  if (error) return [];
  return ((data ?? []) as Applicant[]).map((a) => ({ ...a, max_followers: a.max_followers == null ? null : Number(a.max_followers) }));
}

/** My brand chats: a creator sees brands, a brand sees creators. Empty until SQL 33 is run. */
export async function getBrandChats(supabase: Client): Promise<BrandChat[]> {
  const { data, error } = await supabase.rpc("my_brand_chats");
  if (error) return [];
  return ((data ?? []) as BrandChat[]).map((c) => ({ ...c, unread: Number(c.unread) }));
}

export async function countUnreadBrandMessages(supabase: Client, me: string) {
  const { count, error } = await supabase
    .from("brand_messages")
    .select("id", { count: "exact", head: true })
    .or(`org_id.eq.${me},creator_id.eq.${me}`)
    .neq("sender_id", me)
    .is("read_at", null);
  return error ? 0 : (count ?? 0);
}

/** The latest messages between a brand and a creator, oldest first. */
export async function getBrandThread(supabase: Client, orgId: string, creatorId: string) {
  const { data } = await supabase
    .from("brand_messages")
    .select(BRAND_MESSAGE_COLUMNS)
    .eq("org_id", orgId)
    .eq("creator_id", creatorId)
    .order("created_at", { ascending: false })
    .limit(200);
  return ((data ?? []) as BrandMessage[]).reverse();
}

export async function canBrandChat(supabase: Client, orgId: string, creatorId: string) {
  const { data } = await supabase.rpc("brand_chat_allowed", { p_org: orgId, p_creator: creatorId });
  return data === true;
}

export async function getChatOrg(supabase: Client, orgId: string) {
  const { data } = await supabase.rpc("brand_chat_org", { p_org: orgId });
  const row = Array.isArray(data) ? data[0] : data;
  return (row as { org_name: string; org_type: "brand" | "agency"; industry: string; website_url: string | null; instagram_handle: string | null } | undefined) ?? null;
}

export type ChatCreator = { user_id: string; handle: string; display_name: string; photo_path: string | null; city_slug: string | null; niches: string[]; is_listed: boolean };

/** The creator a brand may chat with (they said "I'm in"), or null. */
export async function getChatCreator(supabase: Client, handle: string) {
  const { data } = await supabase.rpc("brand_chat_creator", { p_handle: handle });
  const row = Array.isArray(data) ? data[0] : data;
  return (row as ChatCreator | undefined) ?? null;
}
