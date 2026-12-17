"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { BRAND_MESSAGE_MAX, validateBrandCollab } from "@/lib/brand-collabs/catalog";
import { BRAND_MESSAGE_COLUMNS, type BrandMessage } from "@/lib/brand-collabs/data";
import { emailBrandInterest, emailBrandMessage } from "@/lib/email/brand";
import { readProfileBits } from "@/lib/collabs/profile-bits";
import { getCollabGaps } from "@/lib/collabs/ready";
import { saveProfileBits } from "@/lib/collabs/save-profile-bits";
import { getOwnOrganisation } from "@/lib/org/data";
import { requireUser } from "@/lib/profile/data";
import type { FormState } from "@/lib/profile/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TRY_AGAIN = "Something went wrong. Please try again.";
/** Open brand collabs one brand/agency can have at a time. */
const MAX_OPEN = 10;

function str(form: FormData, key: string) {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : "";
}

async function siteUrl() {
  return `https://${(await headers()).get("host")}`;
}

/** Brand/agency: post a brand collab, then open it ("Brand collab posted"). */
export async function postBrandCollab(_prev: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser("/brand/new");
  if (!(await getOwnOrganisation(supabase, user.id))) return { message: "Only brand and agency accounts can post brand collabs." };
  const checked = validateBrandCollab({ requirement: form.get("requirement"), city: form.get("city"), niche: form.get("niche"), followers: form.get("followers") });
  if (!checked.ok) return { errors: checked.errors, message: "Please fix the highlighted fields." };
  const { count } = await supabase
    .from("brand_collabs")
    .select("id", { count: "exact", head: true })
    .eq("org_id", user.id)
    .eq("status", "open")
    .gt("closes_at", new Date().toISOString());
  if ((count ?? 0) >= MAX_OPEN) return { message: `You can have up to ${MAX_OPEN} open brand collabs. Close one first.` };
  const { data, error } = await supabase.from("brand_collabs").insert({ org_id: user.id, ...checked.value }).select("id").single();
  if (error || !data) {
    console.error("brand collab", error);
    return { message: TRY_AGAIN };
  }
  redirect(`/brand/collabs/${data.id}?posted=1`);
}

/** Brand/agency: close one of their brand collabs (no more "I'm in"; chats stay). */
export async function closeBrandCollab(form: FormData) {
  const { supabase, user } = await requireUser("/brand");
  const id = str(form, "id");
  if (!UUID.test(id)) return;
  await supabase.from("brand_collabs").update({ status: "closed" }).eq("id", id).eq("org_id", user.id);
  refresh();
}

/**
 * Creator: "I'm in" on a brand collab. Only with a complete profile (city, niche, Insta page with
 * followers; owner, 17 Dec): the popup sends whatever is missing along with the tap, and it's saved first.
 */
export async function brandImIn(_prev: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser("/home?tab=brands");
  const collabId = str(form, "collab_id");
  if (!UUID.test(collabId)) return { message: TRY_AGAIN };
  if (await getOwnOrganisation(supabase, user.id)) return { message: "Brand accounts can't apply to brand collabs." };
  const gaps = await getCollabGaps(supabase, user.id);
  if (gaps.length) {
    const bits = readProfileBits(form, gaps);
    if (!bits.ok) return { errors: { ...bits.errors, p_needed: "1" }, message: "Please complete your profile first." };
    const saveError = await saveProfileBits(user.id, bits.data);
    if (saveError) return { errors: { p_form: saveError, p_needed: "1" }, message: saveError };
  }
  const { error } = await supabase.from("brand_collab_interests").insert({ collab_id: collabId, creator_id: user.id });
  if (error && error.code !== "23505") {
    console.error("brand im in", error);
    return { message: "This brand collab may have closed. Please refresh." };
  }
  if (!error) {
    const url = await siteUrl();
    after(() => emailBrandInterest(collabId, user.id, url).catch(() => console.error("Brand interest email failed")));
  }
  refresh();
  return { ok: true };
}

/** Creator: take back an "I'm in". */
export async function brandWithdraw(collabId: string) {
  const { supabase, user } = await requireUser("/home?tab=brands");
  if (!UUID.test(collabId)) return;
  await supabase.from("brand_collab_interests").delete().eq("collab_id", collabId).eq("creator_id", user.id);
  refresh();
}

/** Either side of a brand chat sends a message. The database checks the creator said "I'm in" first. */
export async function sendBrandMessage(orgId: string, creatorId: string, body: string): Promise<{ message?: BrandMessage; error?: string }> {
  const { supabase, user } = await requireUser("/messages");
  const text = body.trim();
  if (!UUID.test(orgId) || !UUID.test(creatorId) || (user.id !== orgId && user.id !== creatorId)) return { error: TRY_AGAIN };
  if (!text) return { error: "Write a message first." };
  if (text.length > BRAND_MESSAGE_MAX) return { error: "Keep messages under 2,000 characters." };
  const { data, error } = await supabase
    .from("brand_messages")
    .insert({ org_id: orgId, creator_id: creatorId, sender_id: user.id, body: text })
    .select(BRAND_MESSAGE_COLUMNS)
    .single();
  if (error || !data) return { error: "Couldn't send. Please try again." };
  const url = await siteUrl();
  after(() => emailBrandMessage(orgId, creatorId, user.id, url).catch(() => console.error("Brand message email failed")));
  return { message: data as BrandMessage };
}

/** New messages in a brand chat since `since` (the chat checks every few seconds), and marks them read. */
export async function fetchBrandMessages(orgId: string, creatorId: string, since: string): Promise<BrandMessage[]> {
  const { supabase, user } = await requireUser("/messages");
  if (!UUID.test(orgId) || !UUID.test(creatorId) || (user.id !== orgId && user.id !== creatorId) || Number.isNaN(Date.parse(since))) return [];
  const { data } = await supabase
    .from("brand_messages")
    .select(BRAND_MESSAGE_COLUMNS)
    .eq("org_id", orgId)
    .eq("creator_id", creatorId)
    .gt("created_at", since)
    .order("created_at")
    .limit(100);
  const rows = (data ?? []) as BrandMessage[];
  if (rows.some((m) => m.sender_id !== user.id)) await supabase.rpc("mark_brand_messages_read", { p_org: orgId, p_creator: creatorId });
  return rows;
}
