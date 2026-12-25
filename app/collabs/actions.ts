"use server";

import { refresh, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { connectAndOpenChat } from "@/lib/collabs/accept";
import { readProfileBits } from "@/lib/collabs/profile-bits";
import { getCollabGaps } from "@/lib/collabs/ready";
import { saveProfileBits } from "@/lib/collabs/save-profile-bits";
import { firstJodisSoon } from "@/lib/jodi/first";
import { validateCollab } from "@/lib/collabs/validate";
import { canExtend, closesAtFrom } from "@/lib/collabs/open-days";
import { emailCollabAccepted, emailCollabInterest, emailNewCollab } from "@/lib/email/collab";
import { requireUser } from "@/lib/profile/data";
import { PUBLIC_COLLABS_TAG } from "@/lib/collabs/public";
import type { FormState } from "@/lib/profile/types";

/** Open collabs one member can have at a time. */
const MAX_OPEN_COLLABS = 2;
const TRY_AGAIN = "Something went wrong. Please try again.";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function str(form: FormData, key: string) {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : "";
}

async function siteUrl() {
  return `https://${(await headers()).get("host")}`;
}

function todayInIndia() {
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

export async function createCollab(_prev: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser("/collabs/new");
  const result = validateCollab(form, todayInIndia());
  if (!result.ok) return { errors: result.errors, message: "Please fix the highlighted fields." };
  // Keeps Collabs from filling up with near-identical posts. The Peerpop account has no limit.
  const [{ count: open }, { data: official }] = await Promise.all([
    supabase
      .from("collab_posts")
      .select("id", { count: "exact", head: true })
      .eq("author_id", user.id)
      .eq("status", "open")
      .gt("closes_at", new Date().toISOString()),
    supabase.from("official_accounts").select("user_id").eq("user_id", user.id).maybeSingle(),
  ]);
  if (!official && (open ?? 0) >= MAX_OPEN_COLLABS)
    return { message: `You already have ${MAX_OPEN_COLLABS} open collabs. Close one in My projects to post a new one.` };
  // Missing city, niche or Insta page: the popup sends them with the collab. Save them, then post.
  const gaps = await getCollabGaps(supabase, user.id);
  if (gaps.length) {
    const bits = readProfileBits(form, gaps);
    if (!bits.ok) return { errors: bits.errors, message: "Please complete your profile first." };
    const saveError = await saveProfileBits(user.id, bits.data);
    if (saveError) return { errors: { p_form: saveError }, message: saveError };
    firstJodisSoon(user.id);
  }
  const { data, error } = await supabase
    .from("collab_posts")
    // Open for 14 days (lib/collabs/open-days.ts); the poster can add more from their collab.
    .insert({ ...result.data, author_id: user.id, closes_at: closesAtFrom(Date.now()) })
    .select("id")
    .single();
  if (error || !data) {
    // The database only lets listed creators post.
    if (error?.code === "42501") return { message: "Turn on \"Show my profile in search\" in Edit profile to post a collab." };
    return { message: TRY_AGAIN };
  }
  updateTag(PUBLIC_COLLABS_TAG);
  const site = await siteUrl();
  after(() => emailNewCollab(data.id, site));
  redirect(`/collabs/${data.id}`);
}

export async function closeCollab(form: FormData) {
  const { supabase, user } = await requireUser("/collabs");
  const id = str(form, "id");
  if (!UUID.test(id)) return;
  await supabase.from("collab_posts").update({ status: "closed" }).eq("id", id).eq("author_id", user.id);
  updateTag(PUBLIC_COLLABS_TAG);
  refresh();
}

/** "Keep open 14 more days": only the poster, only near the end (or after time ran out). */
export async function extendCollab(form: FormData) {
  const { supabase, user } = await requireUser("/collabs");
  const id = str(form, "id");
  if (!UUID.test(id)) return;
  const now = Date.now();
  const { data: post } = await supabase.from("collab_posts").select("status, closes_at").eq("id", id).eq("author_id", user.id).maybeSingle();
  if (!post || !canExtend(post, now)) return;
  const from = Math.max(now, Date.parse(post.closes_at as string));
  // A collab whose time ran out comes back: keep the 2-open-collabs rule (the Peerpop account has no limit).
  if (Date.parse(post.closes_at as string) <= now) {
    const [{ count: open }, { data: official }] = await Promise.all([
      supabase
        .from("collab_posts")
        .select("id", { count: "exact", head: true })
        .eq("author_id", user.id)
        .eq("status", "open")
        .gt("closes_at", new Date(now).toISOString()),
      supabase.from("official_accounts").select("user_id").eq("user_id", user.id).maybeSingle(),
    ]);
    if (!official && (open ?? 0) >= MAX_OPEN_COLLABS) return;
  }
  await supabase.from("collab_posts").update({ closes_at: closesAtFrom(from) }).eq("id", id).eq("author_id", user.id);
  updateTag(PUBLIC_COLLABS_TAG);
  refresh();
}

export async function deleteCollab(form: FormData) {
  const { supabase, user } = await requireUser("/collabs");
  const id = str(form, "id");
  if (!UUID.test(id)) return;
  await supabase.from("collab_posts").delete().eq("id", id).eq("author_id", user.id);
  updateTag(PUBLIC_COLLABS_TAG);
  redirect("/collabs?mine=1");
}

export async function expressInterest(_prev: FormState, form: FormData): Promise<FormState> {
  const postId = str(form, "post_id");
  const { supabase, user } = await requireUser(`/collabs/${postId}`);
  if (!UUID.test(postId)) return { message: TRY_AGAIN };
  const message = str(form, "message").slice(0, 300) || null;
  // Owner, 25 Dec: "I'm in" only with a complete profile (city, niche, Instagram or YouTube with followers),
  // same as brand deals. The popup sends whatever is missing with the tap; it's saved first.
  const gaps = await getCollabGaps(supabase, user.id);
  if (gaps.length) {
    const bits = readProfileBits(form, gaps);
    if (!bits.ok) return { errors: { ...bits.errors, p_needed: "1" }, message: "Please complete your profile first." };
    const saveError = await saveProfileBits(user.id, bits.data);
    if (saveError) return { errors: { p_form: saveError, p_needed: "1" }, message: saveError };
  }
  const { error } = await supabase.from("collab_interests").insert({ post_id: postId, user_id: user.id, message });
  if (error) {
    if (error.code === "23505") return { ok: true, message: "You've already shown interest." };
    if (error.message.includes("closed")) return { message: "This project is closed." };
    if (error.message.includes("own post")) return { message: "This is your own collab." };
    if (error.message.includes("cannot respond")) return { message: "You can't respond to this collab." };
    return { message: TRY_AGAIN };
  }
  const { data: post } = await supabase.from("collab_posts").select("author_id").eq("id", postId).maybeSingle();
  const url = await siteUrl();
  if (post) {
    after(() =>
      emailCollabInterest(postId, post.author_id, user.id, message, url).catch(() => console.error("Collab email failed")),
    );
  }
  refresh();
  return { ok: true, message: "Sent! You'll hear back if they accept." };
}

export async function withdrawInterest(form: FormData) {
  const { supabase, user } = await requireUser("/collabs");
  const id = str(form, "id");
  if (!UUID.test(id)) return;
  await supabase.from("collab_interests").delete().eq("id", id).eq("user_id", user.id);
  refresh();
}

async function answer(form: FormData, status: "accepted" | "declined") {
  const { supabase, user } = await requireUser("/collabs");
  const id = str(form, "id");
  if (!UUID.test(id)) return;
  // The database lets only the post's author answer, and only once.
  const { data } = await supabase.from("collab_interests").update({ status }).eq("id", id).select("post_id, user_id");
  const row = data?.[0];
  if (row && status === "accepted") {
    const url = await siteUrl();
    after(() => emailCollabAccepted(row.post_id, user.id, row.user_id, url).catch(() => console.error("Collab email failed")));
    // Connect them and open their chat right away, so the page shows it on refresh.
    await connectAndOpenChat(row.post_id, user.id, row.user_id).catch((err) => console.error("Collab chat failed", err));
    const chat = chatTarget(form);
    if (chat) redirect(chat);
  }
  refresh();
}

/** After Accept, go straight to the chat with them (owner, 18 Dec): the form sends their handle as "chat". */
function chatTarget(form: FormData) {
  const handle = String(form.get("chat") ?? "");
  return /^[a-zA-Z0-9_.-]{1,40}$/.test(handle) ? `/messages/${handle}` : null;
}


export async function acceptInterest(form: FormData) {
  await answer(form, "accepted");
}

export async function declineInterest(form: FormData) {
  await answer(form, "declined");
}
