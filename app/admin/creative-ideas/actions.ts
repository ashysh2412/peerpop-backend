"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { allIdeas, getIdea, publishEdition, sendTestEmail } from "@/lib/creative-ideas/admin";
import { CREATIVE_IDEAS_LIVE, parseHashtags } from "@/lib/creative-ideas/rules";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

async function guard() {
  const supabase = await createClient();
  if (!(await isConfirmedAdmin(supabase))) notFound();
  return supabase;
}

function back(edition: number | null, msg: string): never {
  revalidatePath("/admin/creative-ideas");
  revalidatePath("/home");
  redirect(`/admin/creative-ideas${edition ? `/${edition}` : ""}?msg=${encodeURIComponent(msg)}`);
}

function editionOf(form: FormData) {
  const n = Number(form.get("edition"));
  return Number.isInteger(n) && n >= 1 && n <= 9999 ? n : null;
}

const text = (form: FormData, key: string, max: number) => String(form.get(key) ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);

/** A new edition, as a draft, numbered after the last one. */
export async function createEdition() {
  await guard();
  const db = createAdminClient();
  const ideas = await allIdeas(db);
  if (!ideas) back(null, "Run SQL 37 in Supabase first.");
  const edition = Math.max(0, ...ideas.map((i) => i.edition)) + 1;
  const { error } = await db.from("creative_ideas").insert({
    edition,
    title: "Untitled idea",
    teaser: "Write the homepage teaser here.",
    email_subject: "What if the next Instagram trend started with you?",
  });
  if (error) back(null, "Couldn't create it.");
  redirect(`/admin/creative-ideas/${edition}`);
}

/** Saves every field. The status doesn't change (a draft stays a draft). */
export async function saveEdition(form: FormData) {
  await guard();
  const edition = editionOf(form);
  if (!edition) back(null, "Not found.");
  const fields = {
    title: text(form, "title", 120),
    teaser: text(form, "teaser", 300),
    intro: text(form, "intro", 600),
    examples: text(form, "examples", 2000),
    how_to: text(form, "how_to", 1000),
    end_with: text(form, "end_with", 300),
    call_to_action: text(form, "call_to_action", 600),
    hashtags: parseHashtags(String(form.get("hashtags") ?? "")),
    email_subject: text(form, "email_subject", 150),
    email_body: text(form, "email_body", 1000),
    updated_at: new Date().toISOString(),
  };
  if (fields.title.length < 3 || fields.teaser.length < 3) back(edition, "Add a title and a homepage teaser.");
  const { error } = await createAdminClient().from("creative_ideas").update(fields).eq("edition", edition);
  back(edition, error ? "Couldn't save it." : "Saved.");
}

/** Goes out at the first 11:30 AM IST run on or after this time. */
export async function scheduleEdition(form: FormData) {
  await guard();
  const edition = editionOf(form);
  const when = Date.parse(`${String(form.get("publish_at") ?? "")}:00+05:30`);
  if (!edition || Number.isNaN(when)) back(edition, "Pick a date and time.");
  const { error } = await createAdminClient()
    .from("creative_ideas")
    .update({ status: "scheduled", publish_at: new Date(when).toISOString(), updated_at: new Date().toISOString() })
    .eq("edition", edition)
    .in("status", ["draft", "scheduled", "unpublished"]);
  back(edition, error ? "Couldn't schedule it." : CREATIVE_IDEAS_LIVE ? "Scheduled." : "Scheduled. It will only go out once Creative Ideas are switched on.");
}

/** Back to a draft (cancels a schedule). */
export async function makeDraft(form: FormData) {
  await guard();
  const edition = editionOf(form);
  if (!edition) back(null, "Not found.");
  await createAdminClient().from("creative_ideas").update({ status: "draft", publish_at: null }).eq("edition", edition).eq("status", "scheduled");
  back(edition, "Back to draft.");
}

export async function publishNow(form: FormData) {
  await guard();
  const edition = editionOf(form);
  const db = createAdminClient();
  const idea = edition ? await getIdea(db, edition) : null;
  if (!idea) back(edition, "Not found.");
  const r = await publishEdition(db, idea, Date.now());
  back(edition, r.ok ? `Published. Emailed ${r.emails} creators.` : r.message);
}

/** Takes it off Home and the archive. Members who were emailed see "not found" if they open it. */
export async function unpublish(form: FormData) {
  await guard();
  const edition = editionOf(form);
  if (!edition) back(null, "Not found.");
  await createAdminClient().from("creative_ideas").update({ status: "unpublished", updated_at: new Date().toISOString() }).eq("edition", edition).eq("status", "published");
  back(edition, "Unpublished.");
}

/** One sample email to the admin's own inbox. Nobody else gets anything. */
export async function sendTest(form: FormData) {
  const supabase = await guard();
  const edition = editionOf(form);
  const { data } = await supabase.auth.getUser();
  const to = data.user?.email;
  const idea = edition ? await getIdea(createAdminClient(), edition) : null;
  if (!to || !idea) back(edition, "Couldn't find the edition or your email.");
  const ok = await sendTestEmail(to, idea);
  back(edition, ok ? `Test email sent to ${to}.` : "Email isn't set up here (preview), so nothing was sent.");
}
