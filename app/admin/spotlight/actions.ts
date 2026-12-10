"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { getAwards, getEvent, publishEvent } from "@/lib/spotlight/admin";
import { postBody, recentSpotlightDays, slotTime, type Slot } from "@/lib/spotlight/rules";
import { spotlightEmail } from "@/lib/email/spotlight";
import { sendEmail } from "@/lib/email/send";
import { SITE_URL } from "@/lib/email/prefs";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

async function guard() {
  const supabase = await createClient();
  if (!(await isConfirmedAdmin(supabase))) notFound();
  return supabase;
}

function text(form: FormData, key: string, max: number) {
  return String(form.get(key) ?? "").trim().slice(0, max);
}

function back(id: string, msg: string): never {
  revalidatePath(`/admin/spotlight/${id}`);
  redirect(`/admin/spotlight/${id}?msg=${encodeURIComponent(msg)}`);
}

function parseCount(raw: FormDataEntryValue | null) {
  const n = Number(String(raw ?? "").replace(/[,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 && n <= 1e9 ? Math.round(n) : null;
}

export async function createSpotlight(form: FormData) {
  await guard();
  const title = text(form, "title", 120);
  const category = text(form, "category", 80);
  const platform = form.get("platform") === "youtube" ? "youtube" : "instagram";
  const target = Math.min(20, Math.max(1, Number(form.get("target_count")) || 3));
  if (!title || !category) redirect(`/admin/spotlight?msg=${encodeURIComponent("Add a title and a category.")}`);
  const { data, error } = await createAdminClient()
    .from("spotlight_events")
    .insert({ title, category, description: text(form, "description", 600), platform, target_count: target })
    .select("id")
    .single();
  if (error) redirect(`/admin/spotlight?msg=${encodeURIComponent("Couldn't create it. Has SQL 27 been run?")}`);
  redirect(`/admin/spotlight/${data.id}`);
}

export async function updateSpotlight(form: FormData) {
  await guard();
  const id = String(form.get("id"));
  if (!UUID.test(id)) notFound();
  const db = createAdminClient();
  const e = await getEvent(id, db);
  if (!e) notFound();
  const title = text(form, "title", 120);
  const category = text(form, "category", 80);
  if (!title || !category) back(id, "Add a title and a category.");
  const description = text(form, "description", 600);
  const patch: Record<string, unknown> = { title, category, description, updated_at: new Date().toISOString() };
  patch.target_count = Math.min(20, Math.max(1, Number(form.get("target_count")) || e.target_count));
  // The platform can only change while nobody is picked yet.
  const platform = form.get("platform");
  if (e.status !== "published" && (platform === "instagram" || platform === "youtube") && platform !== e.platform) {
    const { count } = await db.from("spotlight_awards").select("id", { count: "exact", head: true }).eq("event_id", id);
    if ((count ?? 0) > 0) back(id, "Remove the picked creators before switching platform.");
    patch.platform = platform;
  }
  await db.from("spotlight_events").update(patch).eq("id", id);
  // A published Spotlight's post text follows the edit.
  if (e.post_id) await db.from("posts").update({ body: postBody({ title, description }) }).eq("id", e.post_id);
  back(id, "Saved.");
}

export async function addCreator(form: FormData) {
  await guard();
  const id = String(form.get("id"));
  const userId = String(form.get("user_id"));
  if (!UUID.test(id) || !UUID.test(userId)) notFound();
  const db = createAdminClient();
  const e = await getEvent(id, db);
  if (!e) notFound();
  if (e.status === "published") back(id, "This Spotlight is already published.");
  // The 60-day rule: warn, and only go ahead when the admin chose "Add anyway".
  const { data: past } = await db.from("spotlight_awards").select("awarded_at").eq("user_id", userId).eq("status", "active").not("awarded_at", "is", null);
  const days = recentSpotlightDays((past ?? []).map((p) => p.awarded_at as string), Date.now());
  if (days !== null && form.get("override") !== "1") back(id, `They were in the Spotlight ${days} days ago. Use "Add anyway" to pick them again.`);
  const { error } = await db.from("spotlight_awards").insert({
    event_id: id,
    user_id: userId,
    platform: e.platform,
    follower_count: parseCount(form.get("followers")),
    count_source: form.get("verified") === "1" ? "verified" : "admin_checked",
  });
  back(id, error ? (error.code === "23505" ? "Already picked." : "Couldn't add them.") : "Added. Check their count below.");
}

export async function saveCount(form: FormData) {
  await guard();
  const id = String(form.get("id"));
  const award = String(form.get("award_id"));
  if (!UUID.test(id) || !UUID.test(award)) notFound();
  const n = parseCount(form.get("followers"));
  if (n === null) back(id, "Type the count as a number, like 102000.");
  const db = createAdminClient();
  const { data: a } = await db.from("spotlight_awards").select("count_source").eq("id", award).eq("event_id", id).maybeSingle();
  if (!a) notFound();
  await db.from("spotlight_awards").update({ follower_count: n }).eq("id", award);
  back(id, a.count_source === "verified" ? "Saved. (It's still marked Verified from YouTube.)" : "Count saved.");
}

export async function removeCreator(form: FormData) {
  await guard();
  const id = String(form.get("id"));
  const award = String(form.get("award_id"));
  if (!UUID.test(id) || !UUID.test(award)) notFound();
  const db = createAdminClient();
  const e = await getEvent(id, db);
  if (!e || e.status === "published") back(id, "After publishing, use Revoke instead.");
  await db.from("spotlight_awards").delete().eq("id", award).eq("event_id", id);
  back(id, "Removed.");
}

/** Revoke takes the badge away and drops them from the post. Restore puts both back. The record stays. */
export async function setRevoked(form: FormData) {
  await guard();
  const id = String(form.get("id"));
  const award = String(form.get("award_id"));
  if (!UUID.test(id) || !UUID.test(award)) notFound();
  const revoke = form.get("revoke") === "1";
  await createAdminClient()
    .from("spotlight_awards")
    .update(revoke ? { status: "revoked", revoked_at: new Date().toISOString() } : { status: "active", revoked_at: null })
    .eq("id", award)
    .eq("event_id", id);
  back(id, revoke ? "Revoked. Their badge is gone and they're hidden from the post." : "Restored.");
}

export async function publishSpotlight(form: FormData) {
  await guard();
  const id = String(form.get("id"));
  if (!UUID.test(id)) notFound();
  if (form.get("confirm") !== "1") back(id, "Tick the box to confirm first.");
  const db = createAdminClient();
  const e = await getEvent(id, db);
  if (!e) notFound();
  if (e.status === "published") back(id, "Already published.");
  const awards = (await getAwards(id, db)).filter((a) => a.status === "active");
  if (awards.length === 0) back(id, "Pick at least one creator first.");
  if (form.get("when") === "schedule") {
    const at = slotTime(String(form.get("date") ?? ""), (form.get("slot") === "evening" ? "evening" : "morning") as Slot);
    if (!at || Date.parse(at) <= Date.now()) back(id, "Pick a date and time in the future.");
    await db.from("spotlight_events").update({ status: "scheduled", publish_at: at, updated_at: new Date().toISOString() }).eq("id", id);
    back(id, "Scheduled.");
  }
  const result = await publishEvent(id, Date.now(), db);
  revalidatePath("/home");
  back(id, result.ok ? `Published! ${result.emails} email${result.emails === 1 ? "" : "s"} sent, ${result.bells} bells.` : result.message);
}

export async function unschedule(form: FormData) {
  await guard();
  const id = String(form.get("id"));
  if (!UUID.test(id)) notFound();
  await createAdminClient().from("spotlight_events").update({ status: "draft", publish_at: null }).eq("id", id).eq("status", "scheduled");
  back(id, "Schedule cancelled. It's a draft again.");
}

/** Sends any emails that failed again (the ones already sent are never sent twice). */
export async function retryEmails(form: FormData) {
  await guard();
  const id = String(form.get("id"));
  if (!UUID.test(id)) notFound();
  const db = createAdminClient();
  await db.from("spotlight_awards").update({ email_status: "pending" }).eq("event_id", id).eq("email_status", "failed");
  const result = await publishEvent(id, Date.now(), db);
  back(id, result.ok ? `${result.emails} email${result.emails === 1 ? "" : "s"} sent.` : result.message);
}

/** Sends the congratulations email to the admin's own address only, to see it in a real inbox. */
export async function emailMeTest(form: FormData) {
  const supabase = await guard();
  const id = String(form.get("id"));
  if (!UUID.test(id)) notFound();
  const e = await getEvent(id, createAdminClient());
  const { data } = await supabase.auth.getUser();
  if (!e || !data.user?.email) back(id, "No email address found.");
  const mail = spotlightEmail({ name: "Creator", category: e.category, url: `${SITE_URL}/home` });
  const ok = await sendEmail({ to: data.user.email, subject: `[Test] ${mail.subject}`, html: mail.html, text: mail.text });
  back(id, ok ? `Test email sent to ${data.user.email}.` : "Email isn't set up here, so nothing was sent.");
}
