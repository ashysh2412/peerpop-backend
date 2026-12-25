"use server";

import { revalidatePath, updateTag } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { canPublishHere, getAwards, getEvent, nextEdition, profileCount, publishEvent } from "@/lib/spotlight/admin";
import { SPOTLIGHT_TAG } from "@/lib/spotlight/editions";
import { prepareWeeklyDraft } from "@/lib/spotlight/auto-draft";
import { EDITION_BELL_FEATURED, NO_THEME, editionBellEveryone, postBody, recentSpotlightDays, slotTime, type Slot } from "@/lib/spotlight/rules";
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

function back(id: string, msg: string, platform?: string): never {
  revalidatePath(`/admin/spotlight/${id}`);
  // The public Spotlight pages and the homepage box show the change straight away.
  updateTag(SPOTLIGHT_TAG);
  redirect(`/admin/spotlight/${id}?msg=${encodeURIComponent(msg)}${platform ? `&p=${platform}` : ""}`);
}

function parseCount(raw: FormDataEntryValue | null) {
  const n = Number(String(raw ?? "").replace(/[,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 && n <= 1e9 ? Math.round(n) : null;
}

/** A new weekly edition (draft): numbered automatically, no counts, any craft. */
export async function createEdition(form: FormData) {
  await guard();
  // No theme is fine: the post then reads "Celebrating our Creators", and each card shows its own category.
  const category = text(form, "category", 80) || NO_THEME;
  const target = Math.min(20, Math.max(1, Number(form.get("target_count")) || 3));
  const db = createAdminClient();
  const edition = Math.min(9999, Math.max(1, Number(form.get("edition")) || (await nextEdition(db))));
  const { data, error } = await db
    .from("spotlight_events")
    .insert({
      kind: "edition",
      edition,
      title: "Peerpop Spotlight",
      category,
      tagline: text(form, "tagline", 160),
      description: text(form, "description", 600),
      platform: null,
      target_count: target,
      bell_featured: EDITION_BELL_FEATURED,
      bell_everyone: editionBellEveryone(target),
    })
    .select("id")
    .single();
  if (error) {
    const why = error.code === "23505" ? `Edition ${edition} already exists.` : "Couldn't create it. Has SQL 34 been run?";
    redirect(`/admin/spotlight?msg=${encodeURIComponent(why)}`);
  }
  redirect(`/admin/spotlight/${data.id}`);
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
  const category = text(form, "category", 80) || (e.kind === "edition" ? NO_THEME : "");
  if (!title || !category) back(id, "Add a title and a category.");
  const description = text(form, "description", 600);
  const patch: Record<string, unknown> = { title, category, description, updated_at: new Date().toISOString() };
  patch.target_count = Math.min(20, Math.max(1, Number(form.get("target_count")) || e.target_count));
  if (e.kind === "edition") {
    patch.tagline = text(form, "tagline", 160);
    patch.bell_featured = text(form, "bell_featured", 300) || null;
    patch.bell_everyone = text(form, "bell_everyone", 300) || null;
    const n = Number(form.get("edition"));
    if (Number.isInteger(n) && n >= 1 && n <= 9999) patch.edition = n;
  }
  const { error } = await db.from("spotlight_events").update(patch).eq("id", id);
  if (error) back(id, error.code === "23505" ? "That edition number is already used." : "Couldn't save. Please try again.");
  // A published Spotlight's post text follows the edit.
  if (e.post_id) await db.from("posts").update({ body: postBody({ ...e, ...(patch as object), title, description }) }).eq("id", e.post_id);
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
  const edition = e.kind === "edition";
  // In an edition, their first profile video is featured until the admin picks another.
  const { data: firstVideo } = edition
    ? await db.from("profile_videos").select("id").eq("user_id", userId).order("position").limit(1).maybeSingle()
    : { data: null };
  // Their follower count comes from their profile, like the 10 Dec Spotlight; it can be corrected below.
  const counted = edition ? await profileCount(userId, db) : null;
  const { error } = await db.from("spotlight_awards").insert(
    edition
      ? {
          event_id: id,
          user_id: userId,
          platform: counted?.platform ?? "instagram",
          follower_count: counted?.followers ?? null,
          count_source: counted?.verified ? "verified" : "admin_checked",
          specialisation: null,
          video_id: (firstVideo?.id as string | undefined) ?? null,
        }
      : {
          event_id: id,
          user_id: userId,
          platform: form.get("platform") === "youtube" ? "youtube" : "instagram",
          follower_count: parseCount(form.get("followers")),
          count_source: form.get("verified") === "1" ? "verified" : "admin_checked",
        },
  );
  if (edition)
    back(id, error ? (error.code === "23505" ? "Already picked." : "Couldn't add them.") : counted ? "Added with the follower count from their profile." : "Added. They have no follower count on their profile: type it below.");
  back(id, error ? (error.code === "23505" ? "Already picked." : "Couldn't add them.") : "Added. Check their count below.", form.get("platform") === "youtube" ? "youtube" : "instagram");
}

/** An edition creator's craft line, short intro and featured video. */
export async function saveFeature(form: FormData) {
  await guard();
  const id = String(form.get("id"));
  const award = String(form.get("award_id"));
  if (!UUID.test(id) || !UUID.test(award)) notFound();
  const db = createAdminClient();
  const { data: a } = await db.from("spotlight_awards").select("user_id").eq("id", award).eq("event_id", id).maybeSingle();
  if (!a) notFound();
  const video = String(form.get("video_id") ?? "");
  // Only one of their own videos can be featured.
  const ok = UUID.test(video) ? (await db.from("profile_videos").select("id").eq("id", video).eq("user_id", a.user_id).maybeSingle()).data : null;
  const { error } = await db
    .from("spotlight_awards")
    .update({ specialisation: text(form, "specialisation", 60) || null, intro: text(form, "intro", 400) || null, video_id: ok ? video : null })
    .eq("id", award);
  back(id, error ? "Couldn't save. Has SQL 34 been run?" : "Saved.");
}

/** Takes a published Spotlight down: badges, page and post disappear for members. Nothing is deleted or sent again. */
export async function unpublishSpotlight(form: FormData) {
  await guard();
  const id = String(form.get("id"));
  if (!UUID.test(id)) notFound();
  if (form.get("confirm") !== "1") back(id, "Tick the box to confirm first.");
  await createAdminClient().from("spotlight_events").update({ status: "draft", publish_at: null, updated_at: new Date().toISOString() }).eq("id", id).eq("status", "published");
  revalidatePath("/home");
  back(id, "Unpublished. Members can't see it now. Publishing again sends no new bells or emails.");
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
  // Editions pick the platform here; older Spotlights keep theirs.
  const platform = form.get("platform");
  await db
    .from("spotlight_awards")
    .update(platform === "instagram" || platform === "youtube" ? { follower_count: n, platform } : { follower_count: n })
    .eq("id", award);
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
  // Someone who was already featured (then unpublished) keeps their record: use Revoke instead.
  await db.from("spotlight_awards").delete().eq("id", award).eq("event_id", id).is("awarded_at", null);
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
  if (!canPublishHere()) back(id, "This is a preview copy of Peerpop, so nothing was published or sent. Publish from www.peerpop.in.");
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

/** Fills in every picked creator's missing follower count from their profile. */
export async function fillCounts(form: FormData) {
  await guard();
  const id = String(form.get("id"));
  if (!UUID.test(id)) notFound();
  const db = createAdminClient();
  const awards = (await getAwards(id, db)).filter((a) => a.follower_count === null);
  let filled = 0;
  for (const a of awards) {
    const c = await profileCount(a.user_id, db);
    if (!c) continue;
    await db.from("spotlight_awards").update({ platform: c.platform, follower_count: c.followers, count_source: c.verified ? "verified" : "admin_checked" }).eq("id", a.id);
    filled++;
  }
  back(id, filled ? `Filled ${filled} count${filled === 1 ? "" : "s"} from profiles.` : "No counts found on their profiles. Type them in.");
}

/** "Suggest creators now": the Wednesday draft, made straight away. Nothing is sent. */
export async function suggestNow() {
  await guard();
  const r = await prepareWeeklyDraft(Date.now(), { force: true });
  if (r.id && r.status === "exists") redirect(`/admin/spotlight/${r.id}?msg=${encodeURIComponent("There's already a draft with creators in it. Here it is.")}`);
  if (r.id && r.added) redirect(`/admin/spotlight/${r.id}?msg=${encodeURIComponent(`Draft ready with ${r.added} suggested creators. Swap anyone you like, then Publish.`)}`);
  redirect(`/admin/spotlight?msg=${encodeURIComponent("Couldn't find creators to suggest. Pick them by hand.")}`);
}
