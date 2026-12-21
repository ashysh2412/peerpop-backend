"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { parseFollowers } from "@/lib/jodi/basics";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Admin: one tap on a creator's typed-in follower number (SQL 39).
 * "verify" saves the number the admin typed (the real one from Instagram) and marks it Verified.
 * "unverify" takes the tick off. "clear" removes the number, for clearly fake ones.
 * Accounts verified through YouTube itself are never touched.
 */
export async function checkFollowers(form: FormData) {
  if (!(await isConfirmedAdmin(await createClient()))) notFound();
  const id = String(form.get("account_id") ?? "");
  const what = String(form.get("do") ?? "");
  if (!UUID.test(id)) return;
  const db = createAdminClient();
  let fields: Record<string, unknown>;
  if (what === "verify") {
    const n = parseFollowers(String(form.get("followers") ?? ""));
    if (n === null || n === "invalid") return;
    fields = { self_followers: n, checked_at: new Date().toISOString() };
  } else if (what === "unverify") {
    fields = { checked_at: null };
  } else if (what === "clear") {
    fields = { self_followers: null, checked_at: null };
  } else return;
  const { error } = await db.from("platform_accounts").update(fields).eq("id", id).eq("source", "self_reported");
  if (error) console.error("check followers", error.message);
  revalidatePath("/admin/followers");
  revalidatePath("/creators");
}
