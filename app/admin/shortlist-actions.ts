"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function refreshPages() {
  revalidatePath("/admin/creators");
  revalidatePath("/admin/users/[id]", "page");
  revalidatePath("/creators/[handle]", "page");
}

/** Admin only: adds a creator to the Shortlist (on=1) or takes them off. */
export async function toggleShortlist(form: FormData) {
  if (!(await isConfirmedAdmin(await createClient()))) notFound();
  const id = String(form.get("user_id") ?? "");
  if (!UUID.test(id)) return;
  const db = createAdminClient();
  if (form.get("on") === "1") await db.from("admin_shortlist").upsert({ user_id: id }, { onConflict: "user_id", ignoreDuplicates: true });
  else await db.from("admin_shortlist").delete().eq("user_id", id);
  refreshPages();
}

/** Admin only: a short private note on a shortlisted creator ("Spotlight 24 Dec", "Fits Nykaa brief"). */
export async function saveShortlistNote(form: FormData) {
  if (!(await isConfirmedAdmin(await createClient()))) notFound();
  const id = String(form.get("user_id") ?? "");
  if (!UUID.test(id)) return;
  const note = String(form.get("note") ?? "").trim().slice(0, 300) || null;
  await createAdminClient().from("admin_shortlist").update({ note }).eq("user_id", id);
  refreshPages();
}
