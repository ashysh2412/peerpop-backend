"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Shows or hides one creator on the website's Find creators page. */
export async function togglePick(form: FormData) {
  if (!(await isConfirmedAdmin(await createClient()))) notFound();
  const db = createAdminClient();
  const id = String(form.get("user_id") ?? "");
  if (!UUID.test(id)) return;
  if (form.get("on") === "1") await db.from("website_picks").upsert({ user_id: id }, { onConflict: "user_id", ignoreDuplicates: true });
  else await db.from("website_picks").delete().eq("user_id", id);
  revalidatePath("/admin/website");
  revalidatePath("/creators");
}
