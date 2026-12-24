"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { CITIES } from "@/lib/catalog";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const KINDS = new Set(["news", "event", "deal"]);

async function admin() {
  if (!(await isConfirmedAdmin(await createClient()))) notFound();
  return createAdminClient();
}

function refresh() {
  revalidatePath("/admin/news");
  revalidatePath("/news");
  revalidatePath("/home");
}

const text = (form: FormData, key: string, max: number) => String(form.get(key) ?? "").trim().slice(0, max);
const date = (form: FormData, key: string) => {
  const v = text(form, key, 10);
  return DATE.test(v) ? v : null;
};

/** Publish, hide or bring back one item. */
export async function setNewsStatus(form: FormData) {
  const db = await admin();
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  if (!UUID.test(id) || !["published", "hidden", "draft"].includes(status)) return;
  await db
    .from("creator_news")
    .update({ status, ...(status === "published" ? { published_at: new Date().toISOString() } : {}) })
    .eq("id", id);
  refresh();
}

/** Publish every draft at once. */
export async function publishAllDrafts() {
  const db = await admin();
  await db.from("creator_news").update({ status: "published", published_at: new Date().toISOString() }).eq("status", "draft");
  refresh();
}

/** Add an item by hand (it goes live straight away), or edit one. */
export async function saveNewsItem(form: FormData) {
  const db = await admin();
  const id = String(form.get("id") ?? "");
  const kind = String(form.get("kind") ?? "");
  const url = text(form, "url", 600);
  const title = text(form, "title", 140);
  const source = text(form, "source_name", 60);
  if (!KINDS.has(kind) || !/^https:\/\/\S+$/.test(url) || title.length < 3 || source.length < 2) return;
  const city = text(form, "city_slug", 40);
  const row = {
    kind,
    title,
    url,
    source_name: source,
    summary: text(form, "summary", 400),
    tag: text(form, "tag", 24) || null,
    item_date: date(form, "item_date"),
    end_date: date(form, "end_date"),
    city_slug: CITIES.some(([slug]) => slug === city) ? city : null,
    place: text(form, "place", 60) || null,
  };
  if (UUID.test(id)) await db.from("creator_news").update(row).eq("id", id);
  else await db.from("creator_news").insert({ ...row, status: "published", published_at: new Date().toISOString(), added_by: "admin" });
  refresh();
}
