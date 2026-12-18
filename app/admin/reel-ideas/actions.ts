"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { REEL_IDEAS_ON, type ReelIdea } from "@/lib/reel-ideas/rules";
import { adminIdeas, postNextIdea, sendTestIdea } from "@/lib/reel-ideas/run";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

async function guard() {
  const supabase = await createClient();
  if (!(await isConfirmedAdmin(supabase))) notFound();
  return supabase;
}

function back(msg: string): never {
  revalidatePath("/admin/reel-ideas");
  revalidatePath("/reel-ideas");
  redirect(`/admin/reel-ideas?msg=${encodeURIComponent(msg)}`);
}

function fields(form: FormData) {
  return {
    title: String(form.get("title") ?? "").trim().slice(0, 80),
    idea: String(form.get("idea") ?? "").trim().slice(0, 600),
    hook: String(form.get("hook") ?? "").trim().slice(0, 160),
  };
}

export async function addIdea(form: FormData) {
  await guard();
  const f = fields(form);
  if (f.title.length < 3 || f.idea.length < 10) back("Add a title and a few words about the idea.");
  const db = createAdminClient();
  const ideas = await adminIdeas(db);
  if (!ideas) back("Run SQL 37 in Supabase first.");
  const last = Math.max(0, ...ideas.queue.map((i) => i.position));
  const { error } = await db.from("reel_ideas").insert({ ...f, position: last + 1 });
  back(error ? "Couldn't add it." : "Added to the end of the queue.");
}

export async function editIdea(form: FormData) {
  await guard();
  const id = String(form.get("id") ?? "");
  const f = fields(form);
  if (!UUID.test(id) || f.title.length < 3 || f.idea.length < 10) back("Add a title and a few words about the idea.");
  const { error } = await createAdminClient().from("reel_ideas").update(f).eq("id", id);
  back(error ? "Couldn't save it." : "Saved.");
}

export async function deleteIdea(form: FormData) {
  await guard();
  const id = String(form.get("id") ?? "");
  if (!UUID.test(id)) back("Not found.");
  // Only queued ideas: a posted one stays, since members may have shared reels for it.
  await createAdminClient().from("reel_ideas").delete().eq("id", id).is("published_at", null);
  back("Deleted.");
}

/** Moves a queued idea to the front, so it goes out next. */
export async function makeNext(form: FormData) {
  await guard();
  const id = String(form.get("id") ?? "");
  const db = createAdminClient();
  const ideas = await adminIdeas(db);
  if (!ideas || !UUID.test(id)) back("Not found.");
  const first = Math.min(...ideas.queue.map((i) => i.position));
  await db.from("reel_ideas").update({ position: first - 1 }).eq("id", id);
  back("It goes out next.");
}

/** One sample email to the admin's own inbox. Nobody else gets anything. */
export async function sendTest(form: FormData) {
  const supabase = await guard();
  const { data } = await supabase.auth.getUser();
  const to = data.user?.email;
  const id = String(form.get("id") ?? "");
  const db = createAdminClient();
  const { data: idea } = await db.from("reel_ideas").select("*").eq("id", id).maybeSingle();
  if (!to || !idea) back("Couldn't find the idea or your email.");
  const ok = await sendTestIdea(to, "Peerpop", idea as ReelIdea);
  back(ok ? `Test email sent to ${to}.` : "Email isn't set up here (preview), so nothing was sent.");
}

/** Posts the next idea now and emails every creator. Only once it's switched on. */
export async function postNow() {
  await guard();
  if (!REEL_IDEAS_ON) back("Reel ideas are switched off until go live.");
  const { posted, emails } = await postNextIdea(createAdminClient(), Date.now());
  back(posted ? `Posted "${posted}" and emailed ${emails} creators.` : "Nothing in the queue.");
}
